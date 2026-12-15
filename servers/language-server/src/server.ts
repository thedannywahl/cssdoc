/**
 * The LSP wiring: connect the {@link CssDocLanguageService} to a `vscode-languageserver` connection
 * over stdio. Kept thin — every request handler just translates to/from the service. Source paths
 * come from the governing project configuration.
 *
 * @module
 */
import { readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

import {
  CssDocConfigFile,
  createProjectLoader,
  discoverProjectSources,
  findConfigFile,
} from "@cssdoc/config";
import type { ExampleFilter } from "@cssdoc/core";
import { detectEmbeddedHost, projectCss } from "@cssdoc/embedded";
import { createIndex } from "@cssdoc/index";
import { resolveRuleSeverities } from "@cssdoc/providers";
import { TextDocument } from "vscode-languageserver-textdocument";
import {
  DiagnosticSeverity,
  DidChangeConfigurationNotification,
  DidChangeWatchedFilesNotification,
  FileChangeType,
  MessageType,
  ShowMessageNotification,
  ProposedFeatures,
  TextDocuments,
  type DidChangeWatchedFilesParams,
  createConnection,
} from "vscode-languageserver/node";

import { SERVER_CAPABILITIES } from "./server/capabilities.ts";
import { featureRefreshSupport, refreshClientFeatures } from "./server/feature-refresh.ts";
import { registerFeatures } from "./server/features.ts";
import { documentOverrides, fsPathOf, workspacePaths } from "./server/paths.ts";
import { ScopeBuilder, type ScopeGroup } from "./server/scopes.ts";
import {
  canRefreshConfigScope,
  mayBeConfig,
  mayBeProjectSource,
  mayBeProvider,
  selectScopesToRefresh,
} from "./server/watch-changes.ts";
import { watcherPatterns } from "./server/watch-patterns.ts";
import { type ConfigScope, CssDocLanguageService } from "./service.ts";
import type { EmbeddedOptionsProvider } from "./service/embedded-options.ts";
import {
  type ClientSettings,
  discoverConfigDirectories,
  parseClientSettings,
  parseInitializationOptions,
  parsePushedSettings,
} from "./workspace.ts";

/** Connects LSP requests and workspace events to the shared CSSDoc language service. */
class LanguageServer {
  private readonly connection = createConnection(ProposedFeatures.all);

  private readonly documents = new TextDocuments(TextDocument);

  private readonly service: CssDocLanguageService;

  private readonly hoverFilters = new Map<string, ExampleFilter | null>();

  private readonly configFiles = new Map<string, CssDocConfigFile>();

  private readonly scopeCache = new Map<string, ConfigScope>();

  private readonly providerInputs = new Map<
    string,
    { sourcePaths: readonly string[]; complete: boolean }
  >();

  private readonly loadProject: ReturnType<typeof createProjectLoader>;

  private readonly scopeBuilder: ScopeBuilder;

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

  private awaitingInitialConfiguration = false;

  private supportsConfigurationChanges = false;

  private refreshSupport = featureRefreshSupport({});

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

  constructor(embedded?: EmbeddedOptionsProvider) {
    this.service = new CssDocLanguageService(createIndex(""), undefined, embedded);
    this.loadProject = createProjectLoader({ embedded });
    this.scopeBuilder = new ScopeBuilder({
      loadProject: this.loadProject,
      documentOverrides: () => this.documentOverrides(),
      reportProjectErrors: (path, messages) => this.reportProjectErrors(path, messages),
      readIndexable: (path) => this.readIndexable(path),
      optionsFor: (root) => this.optionsFor(root),
      providerInputs: this.providerInputs,
      reportConfigErrors: (config) => this.reportConfigErrors(config),
      console: this.connection.console,
    });
  }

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
      for (const dir of this.discoverConfigDirectories(root, options)) {
        this.addScopeGroup(groups, this.configForFolder(dir), root);
      }
    } catch (error) {
      this.connection.console.warn(`Cannot discover configs in ${root}: ${String(error)}`);
    }
  }

  private discoverConfigDirectories(root: string, options: ClientSettings): string[] {
    if (this.awaitingInitialConfiguration) return [];
    return discoverConfigDirectories(root, options, (directory, error) => {
      this.connection.console.warn(`Cannot discover configs in ${directory}: ${String(error)}`);
    });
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

  private readonly updateScopeCache = (
    groups: Map<string, ScopeGroup>,
    rebuildAll: boolean,
    affectedKeys: Set<string>,
    reuseInputs: boolean,
  ): void => {
    for (const [key, group] of groups) {
      if (!this.scopeCache.has(key)) affectedKeys.add(key);
      if (rebuildAll || affectedKeys.has(key)) {
        this.scopeCache.set(key, this.scopeBuilder.createScope(group, reuseInputs));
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

  private readonly rebuild = (
    affectedPaths?: readonly string[],
    reuseInputs = false,
  ): Set<string> => {
    // Group the documented CSS by the nearest `cssdoc.json` (walking up per file), so a monorepo with
    // a config per package gets one scope per config — each with its own convention/severities/naming.
    const groups = new Map<string, ScopeGroup>();
    this.addWorkspaceScopeGroups(groups);
    this.addCssScopeGroups(groups);
    if (groups.size === 0) {
      this.resetScopes();
      return new Set();
    }
    const { rebuildAll, affectedKeys } = selectScopesToRefresh(
      groups,
      affectedPaths,
      this.scopeKeys,
      this.scopeKeyForPath,
      this.watchChangeContext(),
    );
    this.scopeKeys = new Set(groups.keys());
    this.updateScopeCache(groups, rebuildAll, affectedKeys, reuseInputs && !rebuildAll);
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

  private watchChangeContext() {
    return {
      configFiles: this.configFiles,
      providerInputs: this.providerInputs,
      warn: (message: string) => this.connection.console.warn(message),
    };
  }

  private readonly watchedFilesChanged = (event: DidChangeWatchedFilesParams): void => {
    const context = this.watchChangeContext();
    const changes = event.changes.filter(({ uri }) => {
      const path = fsPathOf(uri);
      return path
        ? this.cssPaths.includes(path) ||
            mayBeConfig(context, path) ||
            mayBeProjectSource(context, path) ||
            mayBeProvider(context, path)
        : uri.endsWith(".json") || uri.endsWith(".jsonc");
    });
    if (changes.length === 0) return;
    const paths = changes.flatMap(({ uri }) => {
      const path = fsPathOf(uri);
      return path ? [path] : [];
    });
    const configChanged =
      paths.some((path) => mayBeConfig(context, path)) ||
      changes.some(
        ({ uri }) => !fsPathOf(uri) && (uri.endsWith(".json") || uri.endsWith(".jsonc")),
      );
    const scopedConfigChange =
      configChanged &&
      changes.every(({ uri, type }) => {
        const path = fsPathOf(uri);
        return (
          path !== undefined &&
          type === FileChangeType.Changed &&
          canRefreshConfigScope(context, path)
        );
      });
    if (configChanged) this.configFiles.clear();
    this.scheduleRefresh(
      true,
      (!configChanged || scopedConfigChange) && paths.length > 0 ? paths : undefined,
      configChanged,
    );
  };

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

  private documentOverrides(): Map<string, string> {
    return documentOverrides(this.documents.all());
  }

  private discoverProjectFiles(): string[] {
    const configs = new Map<string, CssDocConfigFile>();
    const rememberConfig = (directory: string): void => {
      const config = this.configForFolder(directory);
      if (!config.fileNotFound && !config.hasErrors) configs.set(config.filePath, config);
    };
    for (const root of this.workspaceRoots) {
      const directories = [root, ...this.discoverConfigDirectories(root, this.optionsFor(root))];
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
        codeDescription: d.codeDescription,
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

  private readonly scheduleRefresh = (
    discover = true,
    changedPaths?: readonly string[],
    reregisterWatchers = false,
    retainScheduledRefresh = false,
  ): void => {
    this.refreshNeedsDiscovery ||= discover;
    this.refreshWatcherRegistration ||= reregisterWatchers;
    if (changedPaths === undefined) this.refreshAllScopes = true;
    else for (const path of changedPaths) this.refreshPaths.add(path);
    if (retainScheduledRefresh && this.refreshTimer) return;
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
      const reuseInputs =
        !needsDiscovery &&
        pathsToRefresh !== undefined &&
        pathsToRefresh.every((path) => !mayBeProvider(this.watchChangeContext(), path));
      const affectedScopes = this.rebuild(pathsToRefresh, reuseInputs);
      if (needsWatcherRegistration) void this.registerWatchers();
      let refreshedDocument = false;
      for (const doc of this.documents.all()) {
        const path = fsPathOf(doc.uri);
        if (refreshAll || (path && affectedScopes.has(this.scopeKeyForPath(path)))) {
          refreshedDocument = true;
          this.hoverFilters.delete(doc.uri);
          this.cancelValidation(doc.uri);
          this.validate(doc);
        }
      }
      if (refreshedDocument) refreshClientFeatures(this.connection, this.refreshSupport);
    }, 200);
  };

  private readonly registerWatchers = async (): Promise<void> => {
    if (!this.watchFiles) return;
    const generation = ++this.watcherGeneration;
    try {
      const registration = await this.connection.client.register(
        DidChangeWatchedFilesNotification.type,
        {
          watchers: watcherPatterns({
            supportsRelativePatterns: this.supportsRelativePatterns,
            workspaceRoots: this.workspaceRoots,
            configFiles: this.configFiles,
            providerInputs: this.providerInputs,
            rootFor: this.rootFor,
          }).map((globPattern) => ({ globPattern })),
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
    } catch (error) {
      this.connection.console.warn(`Cannot load cssdoc client settings: ${String(error)}`);
    }
    if (generation !== this.configurationGeneration) return;
    this.awaitingInitialConfiguration = false;
    this.scheduleRefresh(true, undefined, true);
  };

  private registerInitialize(): void {
    this.connection.onInitialize((params) => {
      const options = parseInitializationOptions(params.initializationOptions, (message) =>
        this.connection.console.warn(message),
      );
      this.workspaceRoots = workspacePaths(params.workspaceFolders, params.rootUri, (message) =>
        this.connection.console.warn(message),
      );
      this.initialOptions = options;
      this.refreshSupport = featureRefreshSupport(params.capabilities);
      this.configureHover(
        params.capabilities.textDocument?.hover?.contentFormat,
        options.hoverPresentation,
      );
      this.configureWorkspaceCapabilities(
        params.capabilities.workspace?.didChangeWatchedFiles?.dynamicRegistration,
        params.capabilities.workspace?.didChangeWatchedFiles?.relativePatternSupport,
        params.capabilities.workspace?.workspaceFolders,
        params.capabilities.workspace?.configuration,
        params.capabilities.workspace?.didChangeConfiguration?.dynamicRegistration,
      );
      this.awaitingInitialConfiguration = this.supportsConfiguration;
      this.discover();
      this.configureHoverDetail(options);
      this.rebuild();
      return {
        capabilities: SERVER_CAPABILITIES,
      };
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
    configurationChanges: boolean | undefined,
  ): void {
    this.watchFiles = dynamicFileWatch === true;
    this.supportsRelativePatterns = relativePatternSupport === true;
    this.watchWorkspaceFolders = workspaceFolders === true;
    this.supportsConfiguration = configuration === true;
    this.supportsConfigurationChanges = configurationChanges === true;
  }

  private configureHoverDetail(options: ClientSettings): void {
    if (!options.hoverDetail) return;
    this.service.setHoverDetail(
      options.hoverDetail,
      options.hoverSections ?? {},
      options.hoverSectionOrder,
    );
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
      void this.initializeConfiguration();
    });
  }

  private async initializeConfiguration(): Promise<void> {
    const generation = this.configurationGeneration;
    if (this.supportsConfiguration && this.supportsConfigurationChanges) {
      try {
        await this.connection.client.register(DidChangeConfigurationNotification.type, {});
      } catch (error) {
        this.connection.console.warn(`Cannot register configuration changes: ${String(error)}`);
      }
    }
    if (generation === this.configurationGeneration) await this.requestConfiguration();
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

  /**
   * Refreshes settings on change. Clients with configuration requests are asked again; clients
   * without them push their settings in the notification, layered over initialization options.
   */
  private registerDidChangeConfiguration(): void {
    this.connection.onDidChangeConfiguration(({ settings }: { settings: unknown }) => {
      if (this.supportsConfiguration) {
        void this.requestConfiguration();
        return;
      }
      const pushed = parsePushedSettings(settings, (message) =>
        this.connection.console.warn(message),
      );
      if (pushed === undefined) return;
      this.clientSettings = pushed;
      this.scheduleRefresh(true, undefined, true);
    });
  }

  private readonly documentClosed = (uri: string): void => {
    this.cancelValidation(uri);
    this.hoverFilters.delete(uri);
    void this.connection.sendDiagnostics({ uri, diagnostics: [] });
    const path = fsPathOf(uri);
    if (!path) return;
    this.service.closeDocument(path);
    this.loadProject.forgetOverride(path);
    const lastExternalDocument =
      !this.rootFor(path) &&
      !this.configForFolder(dirname(path)).fileNotFound &&
      !this.documents.all().some((document) => {
        const otherPath = fsPathOf(document.uri);
        return (
          otherPath !== undefined && this.scopeKeyForPath(otherPath) === this.scopeKeyForPath(path)
        );
      });
    if (
      this.cssPaths.includes(path) ||
      mayBeProvider(this.watchChangeContext(), path) ||
      lastExternalDocument
    ) {
      this.scheduleRefresh(true, [path]);
    }
  };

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
      const path = fsPathOf(e.document.uri);
      if (path && this.cssPaths.includes(path)) {
        this.cancelValidation(e.document.uri);
        this.scheduleRefresh(false, [path], false, true);
      } else {
        this.scheduleValidation(e.document.uri);
      }
    });
    this.documents.onDidSave((event) => {
      const path = fsPathOf(event.document.uri);
      if (path && mayBeConfig(this.watchChangeContext(), path)) {
        const scoped = canRefreshConfigScope(this.watchChangeContext(), path);
        this.configFiles.clear();
        this.scheduleRefresh(true, scoped ? [path] : undefined, true);
      } else if (path && mayBeProvider(this.watchChangeContext(), path)) {
        this.scheduleRefresh(true, [path]);
      } else if (path && this.cssPaths.includes(path)) {
        this.scheduleRefresh(false, [path]);
      } else if (path && mayBeProjectSource(this.watchChangeContext(), path)) {
        this.scheduleRefresh(true, [path]);
      }
    });
    this.documents.onDidClose((e) => this.documentClosed(e.document.uri));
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

  listen(): void {
    this.registerInitialize();
    this.registerInitialized();
    this.registerDidChangeConfiguration();
    this.registerDocuments();
    registerFeatures(this.connection, this.documents, this.service, {
      rootFor: this.rootFor,
      optionsFor: this.optionsFor,
      hoverFilterFor: this.hoverFilterFor,
      hoverFormat: () => this.hoverFormat,
    });
    this.documents.listen(this.connection);
    this.connection.listen();
  }
}

/** Start the language server on the Node stdio connection. */
export function startLanguageServer(embedded?: EmbeddedOptionsProvider): void {
  new LanguageServer(embedded).listen();
}
