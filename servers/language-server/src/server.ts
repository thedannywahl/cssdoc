/**
 * The LSP wiring: connect the {@link CssDocLanguageService} to a `vscode-languageserver` connection
 * over stdio. Kept thin — every request handler just translates to/from the service. Source paths
 * come from the governing project configuration.
 *
 * @module
 */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, matchesGlob, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  CssDocConfigFile,
  CSSDOC_CONFIG_FILENAMES,
  createProjectLoader,
  discoverProjectSources,
  findConfigFile,
  projectLintContext,
  resolveProviders,
} from "@cssdoc/config";
import { ModifierMatcher, type CssDocConfiguration, type ExampleFilter } from "@cssdoc/core";
import { dialectForFilename, resolveParser } from "@cssdoc/dialects";
import { detectEmbeddedHost, projectCss } from "@cssdoc/embedded";
import { CssDocIndex, createIndex, indexFromEntries } from "@cssdoc/index";
import { lintOptionsForFile } from "@cssdoc/lint-core";
import { resolveNaming, resolveRuleSeverities } from "@cssdoc/providers";
import { TextDocument } from "vscode-languageserver-textdocument";
import {
  CompletionItemTag,
  DiagnosticSeverity,
  DidChangeWatchedFilesNotification,
  FileChangeType,
  MessageType,
  ShowMessageNotification,
  type InitializeResult,
  type InlayHintParams,
  ProposedFeatures,
  TextDocumentSyncKind,
  TextDocuments,
  type DidChangeWatchedFilesParams,
  createConnection,
} from "vscode-languageserver/node";

import { hoverPlaintext } from "./plaintext.ts";
import { type ConfigScope, CssDocLanguageService, type LspDiagnostic } from "./service.ts";
import {
  type ClientSettings,
  discoverConfigDirectories,
  parseClientSettings,
  parseInitializationOptions,
} from "./workspace.ts";

/** The absolute file path for a document URI, or `undefined` for non-file URIs. */
const fsPathOf = (uri: string): string | undefined => {
  try {
    return fileURLToPath(uri);
  } catch {
    return undefined;
  }
};

/** Collects files governed by one configuration within a workspace folder. */
interface ScopeGroup {
  dir: string;
  workspaceRoot?: string;
  configFile: CssDocConfigFile;
  files: string[];
}

/** A watcher glob, either workspace-wide or scoped to a relative base URI. */
type WatchPattern = string | { baseUri: string; pattern: string };

/** Rejects workspace-relative globs that could escape their configured root. */
function isSafeWatcherPattern(pattern: string): boolean {
  return !isAbsolute(pattern) && !pattern.replaceAll("\\", "/").split("/").includes("..");
}

/** Searches loaded configuration inheritance without revisiting shared ancestors. */
function containsConfigPath(
  configs: CssDocConfigFile[],
  path: string,
  includeErrors: boolean,
): boolean {
  const pending = [...configs];
  const seen = new Set<string>();
  while (pending.length > 0) {
    const config = pending.pop();
    if (!config || seen.has(config.filePath)) continue;
    if (config.filePath === path || (includeErrors && config.hasErrors)) return true;
    seen.add(config.filePath);
    pending.push(...config.extendsFiles);
  }
  return false;
}

/** Connects LSP requests and workspace events to the shared CSSDoc language service. */
class LanguageServer {
  private readonly connection = createConnection(ProposedFeatures.all);

  private readonly documents = new TextDocuments(TextDocument);

  private readonly service = new CssDocLanguageService(createIndex(""));

  private readonly hoverFilters = new Map<string, ExampleFilter | null>();

  private readonly configFiles = new Map<string, CssDocConfigFile>();

  private readonly scopeCache = new Map<string, ConfigScope>();

  private readonly providerInputs = new Map<
    string,
    { sourcePaths: readonly string[]; complete: boolean }
  >();

  private readonly loadProject = createProjectLoader();

  private readonly reportedConfigErrors = new Map<string, string>();

  private readonly reportedProjectErrors = new Map<string, string>();

  private cssPaths: string[] = [];

  private scopeKeys = new Set<string>();

  private workspaceRoots: string[] = [];

  private initialOptions: ClientSettings = {};

  private clientSettings: ClientSettings = {};

  private folderSettings = new Map<string, ClientSettings>();

  private watchFiles = false;

  private supportsRelativePatterns = false;

  private watchWorkspaceFolders = false;

  private supportsConfiguration = false;

  private hoverFormat: "markdown" | "plaintext" = "plaintext";

  private refreshTimer: ReturnType<typeof setTimeout> | undefined;

  private refreshNeedsDiscovery = false;

  private refreshAllScopes = false;

  private refreshWatcherRegistration = false;

  private readonly refreshPaths = new Set<string>();

  private readonly validationTimers = new Map<string, ReturnType<typeof setTimeout>>();

  private watcher: { dispose: () => void } | undefined;

  private watcherGeneration = 0;

  private configurationGeneration = 0;

  private readonly rootFor = (path: string): string | undefined =>
    this.workspaceRoots
      .filter((root) => {
        const rel = relative(root, path);
        return !rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel);
      })
      .toSorted((a, b) => b.length - a.length)[0];

  private readonly optionsFor = (root?: string): ClientSettings => ({
    ...this.initialOptions,
    ...this.clientSettings,
    ...(root ? this.folderSettings.get(root) : undefined),
  });

  private readonly configForFolder = (folder: string): CssDocConfigFile => {
    const path = findConfigFile(folder);
    if (path === undefined) return CssDocConfigFile.loadForFolder(folder);
    let config = this.configFiles.get(path);
    if (!config) {
      config = CssDocConfigFile.loadFile(path);
      this.configFiles.set(path, config);
    }
    return config;
  };

  private readonly hoverFilterFor = (
    uri: string,
    path: string | undefined,
  ): ExampleFilter | null => {
    if (!path) return null;
    if (this.hoverFilters.has(uri)) return this.hoverFilters.get(uri) ?? null;
    const config = this.configForFolder(dirname(path));
    this.reportConfigErrors(config);
    const configuredFilter = config.render.exampleFilters?.hover;
    const filter = configuredFilter === "all" ? null : (configuredFilter ?? null);
    this.hoverFilters.set(uri, filter);
    return filter;
  };

  private reportConfigErrors(config: CssDocConfigFile): void {
    if (!config.hasErrors) {
      this.reportedConfigErrors.delete(config.filePath);
      return;
    }
    const summary = config.getErrorSummary();
    if (this.reportedConfigErrors.get(config.filePath) === summary) return;
    this.reportedConfigErrors.set(config.filePath, summary);
    this.connection.console.warn(summary);
    void this.connection.sendNotification(ShowMessageNotification.type, {
      type: MessageType.Error,
      message: `CSSDoc configuration has errors. Editor results may use partial settings:\n${summary}`,
    });
  }

  private readonly readSafe = (p: string): string => {
    try {
      return readFileSync(p, "utf8");
    } catch (error) {
      this.connection.console.warn(`Cannot read ${p}: ${String(error)}`);
      return "";
    }
  };

  // Read a file for indexing: plain stylesheets pass through; host files (`.vue`/`.ts`/`.md` …) are
  // projected to CSS first so their embedded, documented components enter the index.
  private readonly readIndexable = (p: string): string => {
    const host = detectEmbeddedHost(p);
    const raw = this.documents.get(pathToFileURL(p).href)?.getText() ?? this.readSafe(p);
    return host ? projectCss(raw, { host }) : raw;
  };

  private addScopeGroup(
    groups: Map<string, ScopeGroup>,
    configFile: CssDocConfigFile,
    root?: string,
    file?: string,
  ): void {
    const dir = configFile.fileNotFound ? (root ?? "") : dirname(configFile.filePath);
    const key = `${root ?? ""}\0${dir}`;
    const group = groups.get(key) ?? { dir, workspaceRoot: root, configFile, files: [] };
    if (file) group.files.push(file);
    groups.set(key, group);
  }

  private addWorkspaceScopeGroups(groups: Map<string, ScopeGroup>): void {
    for (const root of this.workspaceRoots) {
      this.addScopeGroup(groups, this.configForFolder(root), root);
      const options = this.optionsFor(root);
      if (options.providerDiscovery !== false) this.addDiscoveredScopeGroups(groups, root, options);
    }
  }

  private addDiscoveredScopeGroups(
    groups: Map<string, ScopeGroup>,
    root: string,
    options: ClientSettings,
  ): void {
    try {
      for (const dir of discoverConfigDirectories(root, options.providerScanDepth ?? 3)) {
        this.addScopeGroup(groups, this.configForFolder(dir), root);
      }
    } catch (error) {
      this.connection.console.warn(`Cannot discover configs in ${root}: ${String(error)}`);
    }
  }

  private addCssScopeGroups(groups: Map<string, ScopeGroup>): void {
    for (const p of this.cssPaths) {
      this.addScopeGroup(groups, this.configForFolder(dirname(p)), this.rootFor(p), p);
    }
    for (const document of this.documents.all()) {
      const path = fsPathOf(document.uri);
      if (!path) continue;
      const root = this.rootFor(path);
      const config = this.configForFolder(dirname(path));
      if (!config.fileNotFound) this.addScopeGroup(groups, config, root);
    }
  }

  private readonly resetScopes = (): void => {
    this.scopeKeys.clear();
    this.scopeCache.clear();
    this.providerInputs.clear();
    this.configFiles.clear();
    this.reportedConfigErrors.clear();
    this.reportedProjectErrors.clear();
    this.service.setScopes([
      {
        dir: "",
        perFileOnly: true,
        index: createIndex(""),
        severities: resolveRuleSeverities(),
        naming: {},
      },
    ]);
  };

  private readonly selectScopesToRefresh = (
    groups: Map<string, ScopeGroup>,
    affectedPaths?: readonly string[],
  ): { rebuildAll: boolean; affectedKeys: Set<string> } => {
    let rebuildAll = affectedPaths === undefined;
    const affectedKeys = new Set<string>();
    for (const path of affectedPaths ?? []) {
      const matchingKeys = [...groups].flatMap(([key, group]) =>
        group.files.includes(path) ||
        containsConfigPath([group.configFile], path, false) ||
        this.configUsesProvider(group.configFile, path)
          ? [key]
          : [],
      );
      if (matchingKeys.length === 0) rebuildAll = true;
      for (const key of matchingKeys) affectedKeys.add(key);
    }
    return { rebuildAll, affectedKeys };
  };

  private readonly updateScopeCache = (
    groups: Map<string, ScopeGroup>,
    rebuildAll: boolean,
    affectedKeys: Set<string>,
  ): void => {
    for (const [key, group] of groups) {
      if (!this.scopeCache.has(key)) affectedKeys.add(key);
      if (rebuildAll || affectedKeys.has(key)) {
        this.scopeCache.set(key, this.createScope(group));
      }
    }
    for (const key of this.scopeCache.keys()) {
      if (!groups.has(key)) this.scopeCache.delete(key);
    }
  };

  private readonly cleanInactiveConfigState = (groups: Map<string, ScopeGroup>): void => {
    const activeConfigs = new Set([...groups.values()].map((group) => group.configFile.filePath));
    for (const path of this.configFiles.keys()) {
      if (!activeConfigs.has(path) && !this.rootFor(path)) this.configFiles.delete(path);
    }
    for (const path of this.reportedConfigErrors.keys()) {
      if (!activeConfigs.has(path)) this.reportedConfigErrors.delete(path);
    }
    for (const path of this.providerInputs.keys()) {
      if (!activeConfigs.has(path)) this.providerInputs.delete(path);
    }
  };

  private readonly rebuild = (affectedPaths?: readonly string[]): Set<string> => {
    // Group the documented CSS by the nearest `cssdoc.json` (walking up per file), so a monorepo with
    // a config per package gets one scope per config — each with its own convention/severities/naming.
    const groups = new Map<string, ScopeGroup>();
    this.addWorkspaceScopeGroups(groups);
    this.addCssScopeGroups(groups);
    if (groups.size === 0) {
      this.resetScopes();
      return new Set();
    }
    this.scopeKeys = new Set(groups.keys());
    const { rebuildAll, affectedKeys } = this.selectScopesToRefresh(groups, affectedPaths);
    this.updateScopeCache(groups, rebuildAll, affectedKeys);
    this.service.setScopes([...groups.keys()].map((key) => this.scopeCache.get(key)!));
    this.cleanInactiveConfigState(groups);
    return rebuildAll ? new Set(groups.keys()) : affectedKeys;
  };

  private readonly scopeKeyForPath = (path: string): string => {
    const root = this.rootFor(path);
    const config = this.configForFolder(dirname(path));
    const dir = config.fileNotFound ? (root ?? "") : dirname(config.filePath);
    return `${root ?? ""}\0${dir}`;
  };

  private readonly watchedFilesChanged = (event: DidChangeWatchedFilesParams): void => {
    const paths = event.changes.flatMap(({ uri }) => {
      const path = fsPathOf(uri);
      return path ? [path] : [];
    });
    const configChanged =
      paths.some((path) => this.mayBeConfig(path)) ||
      event.changes.some(
        ({ uri }) => !fsPathOf(uri) && (uri.endsWith(".json") || uri.endsWith(".jsonc")),
      );
    const scopedConfigChange =
      configChanged &&
      event.changes.every(({ uri, type }) => {
        const path = fsPathOf(uri);
        return (
          path !== undefined && type === FileChangeType.Changed && this.canRefreshConfigScope(path)
        );
      });
    if (configChanged) this.configFiles.clear();
    this.scheduleRefresh(
      true,
      (!configChanged || scopedConfigChange) && paths.length > 0 ? paths : undefined,
      configChanged,
    );
  };

  private groupIndex(group: ScopeGroup, configuration: CssDocConfiguration) {
    if (!group.configFile.fileNotFound && !group.configFile.hasErrors) {
      const project = this.loadProject(group.configFile, this.documentOverrides());
      this.reportProjectErrors(group.configFile.filePath, project.messages);
      const indexes = project.workspace.sources.map((source) => source.index);
      const values = new Map(indexes.flatMap((index) => [...index.customPropertyValues]));
      return new CssDocIndex(
        indexes.flatMap((index) => index.records),
        undefined,
        indexes[0]?.matcher ?? new ModifierMatcher(configuration.modifierConvention),
        values,
        configuration.globalPrecedence,
        configuration.releaseStageNames,
      );
    }
    const parse = resolveParser(
      group.files.some((file) => dialectForFilename(file) === "scss")
        ? "scss"
        : group.files.some((file) => dialectForFilename(file) === "less")
          ? "less"
          : "css",
    );
    try {
      return createIndex(group.files.map(this.readIndexable).join("\n"), {
        file: group.files.length === 1 ? group.files[0] : undefined,
        configuration,
        parse,
      });
    } catch (error) {
      this.connection.console.warn(
        `Cannot index CSS in ${group.dir || "workspace"}: ${String(error)}`,
      );
      return createIndex("", { configuration });
    }
  }

  private groupProviders(group: ScopeGroup): ReturnType<typeof resolveProviders> {
    const options = this.optionsFor(group.workspaceRoot);
    try {
      const providers = resolveProviders(group.configFile, {
        expandGlobs: options.providerGlobs,
        circularReferenceMode: options.circularReferenceMode,
      });
      this.providerInputs.set(group.configFile.filePath, {
        sourcePaths: providers.sourcePaths,
        complete: providers.complete,
      });
      return providers;
    } catch (error) {
      this.connection.console.error(`Cannot resolve providers for ${group.dir}: ${String(error)}`);
      this.providerInputs.delete(group.configFile.filePath);
      return {
        entries: [],
        sourcePaths: [],
        complete: false,
        messages: [],
        byId: new Map(),
        href: () => undefined,
      };
    }
  }

  private *sourceIndexes(
    files: string[],
    configuration: CssDocConfiguration,
    cache: Map<string, ReturnType<typeof createIndex>>,
  ): Iterable<ReturnType<typeof createIndex>> {
    for (const file of files) {
      let index = cache.get(file);
      if (!index) {
        try {
          index = createIndex(this.readIndexable(file), {
            file,
            configuration,
            parse: resolveParser(dialectForFilename(file)),
          });
          cache.set(file, index);
        } catch (error) {
          this.connection.console.warn(`Cannot index ${file}: ${String(error)}`);
          continue;
        }
      }
      yield index;
    }
  }

  private createScope(group: ScopeGroup): ConfigScope {
    this.reportConfigErrors(group.configFile);
    const configuration = group.configFile.toConfiguration();
    const index = this.groupIndex(group, configuration);
    const providers = this.groupProviders(group);
    for (const message of providers.messages) this.connection.console.warn(message);
    const siblingIndex =
      providers.entries.length > 0
        ? indexFromEntries(
            [...index.entries, ...providers.entries],
            undefined,
            undefined,
            index.matcher,
          )
        : index;
    const cache = new Map<string, ReturnType<typeof createIndex>>();
    const defaultPolicy = lintOptionsForFile(group.configFile);
    const filePolicy = (path: string) => lintOptionsForFile(group.configFile, path);
    return {
      dir: group.dir,
      workspaceRoot: group.workspaceRoot,
      perFileOnly: group.configFile.fileNotFound,
      configuration,
      index,
      definitionIndexes: () =>
        group.configFile.fileNotFound || group.configFile.hasErrors
          ? this.sourceIndexes(group.files, configuration, cache)
          : this.projectDefinitionIndexes(group),
      siblingIndex,
      lintContext: (path, source, current) => this.projectContext(group, path, source, current),
      hoverReferences:
        group.configFile.fileNotFound || group.configFile.hasErrors
          ? undefined
          : () => this.projectHoverReferences(group),
      providerScopeComplete: !group.configFile.hasErrors && providers.complete,
      providerHref: providers.href,
      severities: resolveRuleSeverities(defaultPolicy.rules),
      severitiesForFile: (path: string) => resolveRuleSeverities(filePolicy(path).rules),
      tagSeverities: defaultPolicy.ruleSeveritiesByTag,
      tagSeveritiesForFile: (path: string) => filePolicy(path).ruleSeveritiesByTag ?? {},
      ruleOptions: { ...defaultPolicy.ruleOptions, membership: defaultPolicy.membership },
      lintPolicyForFile: (path: string) => {
        const policy = filePolicy(path);
        return {
          ruleOptions: { ...policy.ruleOptions, membership: policy.membership },
          naming: resolveNaming(policy.naming),
        };
      },
      naming: resolveNaming(defaultPolicy.naming),
      structureIgnore: defaultPolicy.structureIgnore,
    };
  }

  private projectHoverReferences(group: ScopeGroup) {
    const project = this.loadProject(group.configFile, this.documentOverrides());
    this.reportProjectErrors(group.configFile.filePath, project.messages);
    return {
      baseHref: group.configFile.render.baseHref ?? "/",
      extension: ".md",
      view: "author" as const,
      destinations: group.configFile.render.destinations,
      providers: project.providers,
      lookupFor: project.lookupFor,
    };
  }

  private *projectDefinitionIndexes(group: ScopeGroup): Iterable<CssDocIndex> {
    const project = this.loadProject(group.configFile, this.documentOverrides());
    this.reportProjectErrors(group.configFile.filePath, project.messages);
    for (const source of project.workspace.sources) {
      if (source.sourceKey === undefined) throw new Error("Project source has no source key.");
      const { index } = source;
      yield new CssDocIndex(
        [...index.records],
        resolve(group.dir, source.sourceKey),
        index.matcher,
        index.customPropertyValues,
        index.globalPrecedence,
        [...index.releaseStages],
      );
    }
  }

  private projectContext(
    group: ScopeGroup,
    path: string | undefined,
    source: string,
    current: ReturnType<typeof createIndex>,
  ): ReturnType<NonNullable<ConfigScope["lintContext"]>> {
    if (group.configFile.fileNotFound || group.configFile.hasErrors) {
      return {
        siblingIndex: current,
        referenceLookup: { workspace: { complete: false, sources: [{ index: current }] } },
        complete: !group.configFile.hasErrors,
      };
    }
    const overrides = this.documentOverrides();
    if (path) overrides.set(path, source);
    const project = this.loadProject(group.configFile, overrides);
    this.reportProjectErrors(group.configFile.filePath, project.messages);
    const context = projectLintContext(project, group.configFile, path);
    const siblingIndex = indexFromEntries(
      [...current.entries, ...context.siblingEntries, ...context.providerEntries],
      undefined,
      current.globalPrecedence,
      current.matcher,
    );
    const referenceLookup = context.referenceScopeComplete
      ? context.referenceLookup
      : {
          ...context.referenceLookup,
          workspace: {
            ...context.referenceLookup.workspace,
            sources: [...context.referenceLookup.workspace.sources, { index: current }],
            complete: false,
          },
        };
    return {
      siblingIndex,
      referenceLookup,
      complete:
        project.messages.length === 0 &&
        project.workspace.complete &&
        [...project.providers.values()].every((provider) => provider.complete),
    };
  }

  /** Reports changed project loading failures without repeating the same warning. */
  private reportProjectErrors(path: string, messages: readonly string[]): void {
    const summary = messages.join("\n");
    if (summary && this.reportedProjectErrors.get(path) !== summary) {
      this.connection.console.warn(summary);
      this.reportedProjectErrors.set(path, summary);
    } else if (!summary) {
      this.reportedProjectErrors.delete(path);
    }
  }

  /** Collects live source text without retaining closed documents. */
  private documentOverrides(): Map<string, string> {
    const overrides = new Map<string, string>();
    for (const document of this.documents.all()) {
      const file = fsPathOf(document.uri);
      if (file) overrides.set(file, document.getText());
    }
    return overrides;
  }

  private discoverProjectFiles(): string[] {
    const configs = new Map<string, CssDocConfigFile>();
    const rememberConfig = (directory: string): void => {
      const config = this.configForFolder(directory);
      if (!config.fileNotFound && !config.hasErrors) configs.set(config.filePath, config);
    };
    for (const root of this.workspaceRoots) {
      const directories = [root, ...discoverConfigDirectories(root, Number.MAX_SAFE_INTEGER)];
      for (const directory of directories) rememberConfig(directory);
    }
    for (const document of this.documents.all()) {
      const path = fsPathOf(document.uri);
      if (path) rememberConfig(dirname(path));
    }
    return [...configs.values()].flatMap((config) => discoverProjectSources(config));
  }

  private readonly discover = (): void => {
    try {
      this.cssPaths = [...new Set(this.discoverProjectFiles())].toSorted();
    } catch (error) {
      this.connection.console.error(`Cannot discover workspace stylesheets: ${String(error)}`);
    }
  };

  private readonly validate = (doc: TextDocument): void => {
    const diagnostics = this.service
      .diagnostics(doc.getText(), doc.languageId, fsPathOf(doc.uri))
      .map((d) => ({
        range: d.range,
        message: d.message,
        severity: d.severity === 1 ? DiagnosticSeverity.Error : DiagnosticSeverity.Warning,
        code: d.code,
        data: d.data,
      }));
    void this.connection.sendDiagnostics({ uri: doc.uri, diagnostics });
  };

  private readonly cancelValidation = (uri: string): void => {
    const timer = this.validationTimers.get(uri);
    if (timer !== undefined) clearTimeout(timer);
    this.validationTimers.delete(uri);
  };

  private readonly scheduleValidation = (uri: string): void => {
    this.cancelValidation(uri);
    this.validationTimers.set(
      uri,
      setTimeout(() => {
        this.validationTimers.delete(uri);
        const doc = this.documents.get(uri);
        if (doc) this.validate(doc);
      }, 150),
    );
  };

  /** Conservatively identifies new files that may match a configured project source. */
  private mayBeProjectSource(path: string): boolean {
    return [...this.configFiles.values()].some((config) => {
      if (config.fileNotFound || config.hasErrors) return false;
      const key = relative(dirname(config.filePath), path).split(sep).join("/");
      if (!key || key === ".." || key.startsWith("../") || isAbsolute(key)) return false;
      if (config.sources === undefined) return key.endsWith(".css");
      return config.sources.some((pattern) =>
        matchesGlob(key, pattern.startsWith("./") ? pattern.slice(2) : pattern),
      );
    });
  }

  /** Conservatively includes provider files that may not be project sources. */
  private mayBeProvider(path: string): boolean {
    return [...this.configFiles.values()].some((config) => this.configUsesProvider(config, path));
  }

  private configUsesProvider(config: CssDocConfigFile, path: string): boolean {
    const inputs = this.providerInputs.get(config.filePath);
    return config.providers.some((provider) =>
      provider.path.startsWith(".")
        ? matchesGlob(
            path.split(sep).join("/"),
            resolve(dirname(config.filePath), provider.path).split(sep).join("/"),
          )
        : this.packageProviderUsesPath(inputs, path),
    );
  }

  private packageProviderUsesPath(
    inputs: { sourcePaths: readonly string[]; complete: boolean } | undefined,
    path: string,
  ): boolean {
    if (!inputs?.complete || inputs.sourcePaths.includes(path)) return true;
    try {
      return inputs.sourcePaths.includes(realpathSync(path));
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        this.connection.console.warn(`Cannot resolve changed path ${path}: ${String(error)}`);
      }
      return true;
    }
  }

  private mayBeConfig(path: string): boolean {
    const name = basename(path);
    if (name === "package.json" || CSSDOC_CONFIG_FILENAMES.some((file) => file === name)) {
      return true;
    }
    const pending = [...this.configFiles.values()];
    return containsConfigPath(pending, path, name.endsWith(".json") || name.endsWith(".jsonc"));
  }

  private canRefreshConfigScope(path: string): boolean {
    const configs = [...this.configFiles.values()];
    return (
      basename(path) !== "package.json" &&
      existsSync(path) &&
      !configs.some((config) => config.hasErrors) &&
      containsConfigPath(configs, path, false)
    );
  }

  private readonly scheduleRefresh = (
    discover = true,
    changedPaths?: readonly string[],
    reregisterWatchers = false,
  ): void => {
    this.refreshNeedsDiscovery ||= discover;
    this.refreshWatcherRegistration ||= reregisterWatchers;
    if (changedPaths === undefined) this.refreshAllScopes = true;
    else for (const path of changedPaths) this.refreshPaths.add(path);
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = undefined;
      const needsDiscovery = this.refreshNeedsDiscovery;
      const refreshAll = this.refreshAllScopes;
      const needsWatcherRegistration = this.refreshWatcherRegistration;
      const pathsToRefresh = refreshAll ? undefined : [...this.refreshPaths];
      this.refreshNeedsDiscovery = false;
      this.refreshAllScopes = false;
      this.refreshWatcherRegistration = false;
      this.refreshPaths.clear();
      if (needsDiscovery) this.discover();
      const affectedScopes = this.rebuild(pathsToRefresh);
      if (needsWatcherRegistration) void this.registerWatchers();
      for (const doc of this.documents.all()) {
        const path = fsPathOf(doc.uri);
        if (refreshAll || (path && affectedScopes.has(this.scopeKeyForPath(path)))) {
          this.hoverFilters.delete(doc.uri);
          this.cancelValidation(doc.uri);
          this.validate(doc);
        }
      }
    }, 200);
  };

  private readonly addWatcherPattern = (
    patterns: Map<string, { baseUri: string; pattern: string }>,
    root: string,
    pattern: string,
  ): void => {
    const baseUri = pathToFileURL(root).href;
    patterns.set(`${baseUri}\0${pattern}`, { baseUri, pattern });
  };

  private readonly addExtendedConfigPatterns = (
    patterns: Map<string, { baseUri: string; pattern: string }>,
    root: string,
    config: CssDocConfigFile,
  ): void => {
    const pending = [...config.extendsFiles];
    const seen = new Set<string>();
    while (pending.length > 0) {
      const extended = pending.pop();
      if (!extended || seen.has(extended.filePath)) continue;
      seen.add(extended.filePath);
      const extendedPath = relative(root, extended.filePath).split(sep).join("/");
      if (!extendedPath.startsWith("../") && extendedPath !== "..") {
        this.addWatcherPattern(patterns, root, extendedPath);
      } else {
        this.addWatcherPattern(
          patterns,
          dirname(extended.filePath),
          extended.filePath.split(sep).at(-1) ?? "",
        );
      }
      pending.push(...extended.extendsFiles);
    }
  };

  private readonly addConfigWatcherPatterns = (
    patterns: Map<string, { baseUri: string; pattern: string }>,
    root: string,
    config: CssDocConfigFile,
  ): void => {
    const prefix = relative(root, dirname(config.filePath)).split(sep).join("/");
    const addConfigPattern = (pattern: string): void => {
      if (!isSafeWatcherPattern(pattern)) return;
      this.addWatcherPattern(patterns, root, [prefix, pattern].filter(Boolean).join("/"));
    };
    for (const pattern of config.sources ?? ["**/*.css"]) addConfigPattern(pattern);
    for (const provider of config.providers) {
      if (provider.path.startsWith(".")) addConfigPattern(provider.path);
    }
    for (const path of this.providerInputs.get(config.filePath)?.sourcePaths ?? []) {
      this.addWatcherPattern(patterns, dirname(path), basename(path));
    }
    this.addExtendedConfigPatterns(patterns, root, config);
  };

  private readonly addWorkspaceWatcherPatterns = (
    patterns: Map<string, { baseUri: string; pattern: string }>,
    root: string,
  ): void => {
    for (const filename of CSSDOC_CONFIG_FILENAMES) {
      this.addWatcherPattern(patterns, root, `**/${filename}`);
    }
    if (!findConfigFile(root)) this.addWatcherPattern(patterns, root, "**/*.css");
    for (const config of this.configFiles.values()) {
      if (this.rootFor(config.filePath) === root) {
        this.addConfigWatcherPatterns(patterns, root, config);
      }
    }
  };

  private readonly watcherPatterns = (): WatchPattern[] => {
    if (!this.supportsRelativePatterns || this.workspaceRoots.length === 0) {
      return ["**/*.{css,scss,less,vue,svelte,astro,html,js,jsx,ts,tsx,md,mdx,json,jsonc}"];
    }
    const patterns = new Map<string, { baseUri: string; pattern: string }>();
    for (const root of this.workspaceRoots) this.addWorkspaceWatcherPatterns(patterns, root);
    return [...patterns.values()];
  };

  private readonly registerWatchers = async (): Promise<void> => {
    if (!this.watchFiles) return;
    const generation = ++this.watcherGeneration;
    try {
      const registration = await this.connection.client.register(
        DidChangeWatchedFilesNotification.type,
        {
          watchers: this.watcherPatterns().map((globPattern) => ({ globPattern })),
        },
      );
      if (generation !== this.watcherGeneration) {
        registration.dispose();
        return;
      }
      this.watcher?.dispose();
      this.watcher = registration;
    } catch (error) {
      this.connection.console.warn(`Cannot register file watchers: ${String(error)}`);
    }
  };

  private readonly requestConfiguration = async (): Promise<void> => {
    if (!this.supportsConfiguration) return;
    const generation = ++this.configurationGeneration;
    const roots = [...this.workspaceRoots];
    const items =
      roots.length > 0
        ? roots.map((root) => ({ scopeUri: pathToFileURL(root).href, section: "cssdoc" }))
        : [{ section: "cssdoc" }];
    try {
      const values: unknown[] = await this.connection.workspace.getConfiguration(items);
      if (generation !== this.configurationGeneration) return;
      if (roots.length > 0) {
        this.folderSettings = new Map(
          roots.map((root, index) => [root, parseClientSettings(values[index])]),
        );
        this.clientSettings = {};
      } else {
        this.clientSettings = parseClientSettings(values[0]);
        this.folderSettings.clear();
      }
      this.scheduleRefresh(true, undefined, true);
    } catch (error) {
      this.connection.console.warn(`Cannot load cssdoc client settings: ${String(error)}`);
    }
  };

  private registerInitialize(): void {
    this.connection.onInitialize((params) => {
      const options = parseInitializationOptions(params.initializationOptions);
      this.initializeWorkspaceRoots(params.workspaceFolders, params.rootUri);
      this.initialOptions = options;
      this.configureHover(
        params.capabilities.textDocument?.hover?.contentFormat,
        options.hoverPresentation,
      );
      this.configureWorkspaceCapabilities(
        params.capabilities.workspace?.didChangeWatchedFiles?.dynamicRegistration,
        params.capabilities.workspace?.didChangeWatchedFiles?.relativePatternSupport,
        params.capabilities.workspace?.workspaceFolders,
        params.capabilities.workspace?.configuration,
      );
      this.discover();
      this.configureHoverDetail(options);
      this.rebuild();
      return {
        capabilities: this.serverCapabilities(),
      };
    });
  }

  private initializeWorkspaceRoots(
    workspaceFolders: ReadonlyArray<{ uri: string }> | null | undefined,
    rootUri: string | null | undefined,
  ): void {
    const folders = workspaceFolders?.map((folder) => folder.uri) ?? (rootUri ? [rootUri] : []);
    this.workspaceRoots = folders.flatMap((uri) => {
      const path = fsPathOf(uri);
      if (!path) this.connection.console.warn(`Cannot discover CSS in non-file workspace ${uri}`);
      return path ? [path] : [];
    });
  }

  private configureHover(
    formats: readonly string[] | null | undefined,
    hoverPresentation: ClientSettings["hoverPresentation"],
  ): void {
    this.hoverFormat =
      formats?.find(
        (format): format is "markdown" | "plaintext" =>
          format === "markdown" || format === "plaintext",
      ) ?? "plaintext";
    this.service.setHoverPresentation(
      this.hoverFormat === "markdown" ? (hoverPresentation ?? "markdown") : "markdown",
    );
  }

  private configureWorkspaceCapabilities(
    dynamicFileWatch: boolean | undefined,
    relativePatternSupport: boolean | undefined,
    workspaceFolders: boolean | undefined,
    configuration: boolean | undefined,
  ): void {
    this.watchFiles = dynamicFileWatch === true;
    this.supportsRelativePatterns = relativePatternSupport === true;
    this.watchWorkspaceFolders = workspaceFolders === true;
    this.supportsConfiguration = configuration === true;
  }

  private configureHoverDetail(options: ClientSettings): void {
    if (!options.hoverDetail) return;
    this.service.setHoverDetail(
      options.hoverDetail,
      options.hoverSections ?? {},
      options.hoverSectionOrder,
    );
  }

  private serverCapabilities(): InitializeResult["capabilities"] {
    return {
      textDocumentSync: {
        openClose: true,
        change: TextDocumentSyncKind.Incremental,
        save: { includeText: false },
      },
      completionProvider: { triggerCharacters: ["-", '"', "'", "(", " ", "@"] },
      hoverProvider: true,
      definitionProvider: true,
      codeActionProvider: true,
      semanticTokensProvider: {
        legend: {
          tokenTypes: ["keyword", "variable", "type", "comment", "decorator"],
          tokenModifiers: ["deprecated", "modification", "optional"],
        },
        full: true,
      },
      inlayHintProvider: true,
      workspace: { workspaceFolders: { supported: true, changeNotifications: true } },
    };
  }

  private registerInitialized(): void {
    this.connection.onInitialized(() => {
      if (this.watchWorkspaceFolders) {
        this.connection.workspace.onDidChangeWorkspaceFolders((event) => {
          this.removeWorkspaceFolders(event.removed);
          for (const folder of event.added) this.addWorkspaceFolder(folder.uri);
          void this.requestConfiguration();
          this.scheduleRefresh(true, undefined, true);
        });
      }
      void this.registerWatchers();
      void this.requestConfiguration();
    });
  }

  private removeWorkspaceFolders(folders: ReadonlyArray<{ uri: string }>): void {
    const removed = new Set(folders.map((folder) => fsPathOf(folder.uri)));
    this.workspaceRoots = this.workspaceRoots.filter((root) => !removed.has(root));
  }

  private addWorkspaceFolder(uri: string): void {
    const path = fsPathOf(uri);
    if (!path) {
      this.connection.console.warn(`Cannot discover CSS in non-file workspace ${uri}`);
      return;
    }
    if (!this.workspaceRoots.includes(path)) this.workspaceRoots.push(path);
  }

  private registerDidChangeConfiguration(): void {
    this.connection.onDidChangeConfiguration((params) => {
      if (this.supportsConfiguration) {
        void this.requestConfiguration();
        return;
      }
      try {
        const settings: unknown = params.settings;
        if (
          settings !== null &&
          settings !== undefined &&
          (typeof settings !== "object" || Array.isArray(settings))
        ) {
          throw new TypeError("Client settings must be an object");
        }
        this.clientSettings = parseClientSettings(
          settings && "cssdoc" in settings ? settings.cssdoc : undefined,
        );
        this.scheduleRefresh(true, undefined, true);
      } catch (error) {
        this.connection.console.warn(`Cannot load cssdoc client settings: ${String(error)}`);
      }
    });
  }

  private registerDocuments(): void {
    this.documents.onDidOpen((e) => {
      const path = fsPathOf(e.document.uri);
      const root = path ? this.rootFor(path) : undefined;
      if (!path) return;
      this.service.openDocument(path);
      const config = this.configForFolder(dirname(path));
      const key = `${root ?? ""}\0${dirname(config.filePath)}`;
      if (!config.fileNotFound && !this.scopeKeys.has(key)) {
        this.discover();
        this.rebuild();
      }
    });
    this.documents.onDidChangeContent((e) => {
      this.scheduleValidation(e.document.uri);
      const path = fsPathOf(e.document.uri);
      if (path && this.cssPaths.includes(path)) this.scheduleRefresh(false, [path]);
    });
    this.documents.onDidSave((event) => {
      const path = fsPathOf(event.document.uri);
      if (path && this.mayBeConfig(path)) {
        const scoped = this.canRefreshConfigScope(path);
        this.configFiles.clear();
        this.scheduleRefresh(true, scoped ? [path] : undefined, true);
      } else if (path && this.mayBeProvider(path)) {
        this.scheduleRefresh(true, [path]);
      } else if (path && this.cssPaths.includes(path)) {
        this.scheduleRefresh(false, [path]);
      } else if (path && this.mayBeProjectSource(path)) {
        this.scheduleRefresh(true, [path]);
      }
    });
    this.documents.onDidClose((e) => {
      this.cancelValidation(e.document.uri);
      this.hoverFilters.delete(e.document.uri);
      void this.connection.sendDiagnostics({ uri: e.document.uri, diagnostics: [] });
      const path = fsPathOf(e.document.uri);
      if (path) {
        this.service.closeDocument(path);
        this.loadProject.forgetOverride(path);
      }
      if (path && (this.cssPaths.includes(path) || !this.rootFor(path))) {
        this.scheduleRefresh(true, [path]);
      }
    });
    this.connection.onDidChangeWatchedFiles(this.watchedFilesChanged);
    this.connection.onShutdown(() => {
      if (this.refreshTimer) clearTimeout(this.refreshTimer);
      for (const uri of this.validationTimers.keys()) this.cancelValidation(uri);
      for (const path of this.documentOverrides().keys()) this.loadProject.forgetOverride(path);
      this.configFiles.clear();
      this.scopeCache.clear();
      this.providerInputs.clear();
      this.refreshPaths.clear();
      this.reportedConfigErrors.clear();
      this.reportedProjectErrors.clear();
      this.watcherGeneration++;
      this.configurationGeneration++;
    });
  }

  private registerCompletion(): void {
    this.connection.onCompletion((params) => {
      const doc = this.documents.get(params.textDocument.uri);
      if (!doc) return [];
      return this.service
        .completions(
          doc.getText(),
          params.position,
          fsPathOf(params.textDocument.uri),
          doc.languageId,
        )
        .map((c) => ({
          label: c.label,
          kind: c.kind,
          detail: c.detail,
          documentation: c.documentation,
          tags: c.deprecated ? [CompletionItemTag.Deprecated] : undefined,
          sortText: c.sortText,
          textEdit: c.textEdit,
        }));
    });
  }

  private registerHover(): void {
    this.connection.onHover((params) => {
      const doc = this.documents.get(params.textDocument.uri);
      if (!doc) return null;
      const path = fsPathOf(doc.uri);
      const settings = this.optionsFor(path ? this.rootFor(path) : undefined);
      this.service.setHoverDetail(
        settings.hoverDetail ?? "full",
        settings.hoverSections ?? {},
        settings.hoverSectionOrder,
      );
      const hover = this.service.hover(
        doc.getText(),
        params.position,
        path,
        doc.languageId,
        this.hoverFilterFor(doc.uri, path),
      );
      return hover
        ? {
            contents: {
              kind: this.hoverFormat,
              value:
                this.hoverFormat === "plaintext" ? hoverPlaintext(hover.contents) : hover.contents,
            },
          }
        : null;
    });
  }

  private registerDefinition(): void {
    this.connection.onDefinition((params) => {
      const doc = this.documents.get(params.textDocument.uri);
      if (!doc) return null;
      const location = this.service.definition(
        doc.getText(),
        params.position,
        fsPathOf(params.textDocument.uri),
        doc.languageId,
      );
      if (!location?.uri) return null;
      return { uri: pathToFileURL(location.uri).href, range: location.range };
    });
  }

  private registerCodeAction(): void {
    this.connection.onCodeAction((params) => {
      const diagnostics: LspDiagnostic[] = params.context.diagnostics.map((d) => {
        const data: unknown = d.data;
        let replace: string | undefined;
        if (typeof data === "object" && data !== null && "replace" in data) {
          if (data.replace !== undefined && typeof data.replace !== "string") {
            throw new TypeError("cssdoc diagnostic replacement must be a string");
          }
          replace = data.replace;
        }
        return {
          range: d.range,
          message: typeof d.message === "string" ? d.message : "",
          severity: 2,
          code: typeof d.code === "string" ? d.code : undefined,
          data: replace === undefined ? undefined : { replace },
        };
      });
      return this.service.codeActions(diagnostics, fsPathOf(params.textDocument.uri)).map((a) => ({
        title: a.title,
        kind: "quickfix" as const,
        edit: {
          changes: {
            [params.textDocument.uri]: [{ range: a.edit.range, newText: a.edit.newText }],
          },
        },
      }));
    });
  }

  private registerSemanticTokens(): void {
    this.connection.onRequest(
      "textDocument/semanticTokens/full",
      (params: {
        textDocument: {
          uri: string;
        };
      }) => {
        const doc = this.documents.get(params.textDocument.uri);
        if (!doc) return { data: [] };
        const tokens = this.service.semanticTokens(doc.getText(), fsPathOf(doc.uri));
        // Encode tokens in LSP format: build a delta array
        const data: number[] = [];
        let lastLine = 0;
        let lastStart = 0;
        for (const token of tokens.toSorted(
          (a, b) => a.line - b.line || a.startCharacter - b.startCharacter,
        )) {
          data.push(
            token.line - lastLine, // deltaLine
            token.line === lastLine ? token.startCharacter - lastStart : token.startCharacter, // deltaStart
            token.length, // length
            token.tokenType, // tokenType
            token.tokenModifiers,
          );
          lastLine = token.line;
          lastStart = token.startCharacter;
        }
        return { data };
      },
    );
  }

  private registerInlayHints(): void {
    this.connection.onRequest("textDocument/inlayHint", (params: InlayHintParams) => {
      const doc = this.documents.get(params.textDocument.uri);
      if (!doc) return [];
      const hints = this.service.inlayHints(doc.getText(), fsPathOf(doc.uri));
      const offset = (position: { line: number; character: number }): number =>
        doc.offsetAt(position);
      const start = offset(params.range.start);
      const end = offset(params.range.end);
      return hints
        .filter((hint) => offset(hint.position) >= start && offset(hint.position) < end)
        .map((h) => ({
          position: h.position,
          label: h.label,
          kind: h.kind,
          tooltip: h.tooltip,
        }));
    });
  }

  listen(): void {
    this.registerInitialize();
    this.registerInitialized();
    this.registerDidChangeConfiguration();
    this.registerDocuments();
    this.registerCompletion();
    this.registerHover();
    this.registerDefinition();
    this.registerCodeAction();
    this.registerSemanticTokens();
    this.registerInlayHints();
    this.documents.listen(this.connection);
    this.connection.listen();
  }
}

/** Start the language server on the Node stdio connection. */
export function startLanguageServer(): void {
  new LanguageServer().listen();
}
