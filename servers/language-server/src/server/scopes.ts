import { resolve } from "node:path";

import {
  type createProjectLoader,
  projectLintContext,
  resolveProviders,
  type CssDocConfigFile,
} from "@cssdoc/config";
import { ModifierMatcher, type CssDocConfiguration } from "@cssdoc/core";
import { dialectForFilename, resolveParser } from "@cssdoc/dialects";
import { CssDocIndex, createIndex, indexFromEntries, replaceReferenceSource } from "@cssdoc/index";
import { lintOptionsForFile } from "@cssdoc/lint-core";
import { resolveNaming, resolveRuleSeverities } from "@cssdoc/providers";

import type { ConfigScope } from "../service.ts";
import type { ClientSettings } from "../workspace.ts";

/** Collects files governed by one configuration within a workspace folder. */
export interface ScopeGroup {
  dir: string;
  workspaceRoot?: string;
  configFile: CssDocConfigFile;
  files: string[];
}

/** Workspace callbacks and state used to construct configuration scopes. */
interface ScopeContext {
  loadProject: ReturnType<typeof createProjectLoader>;
  documentOverrides: () => Map<string, string>;
  reportProjectErrors: (path: string, messages: readonly string[]) => void;
  readIndexable: (path: string) => string;
  optionsFor: (root?: string) => ClientSettings;
  providerInputs: Map<string, { sourcePaths: readonly string[]; complete: boolean }>;
  reportConfigErrors: (config: CssDocConfigFile) => void;
  console: { warn: (message: string) => void; error: (message: string) => void };
}

/** Immutable configuration and provider inputs for a scope. */
interface ScopeInputs {
  configuration: CssDocConfiguration;
  providers: ReturnType<typeof resolveProviders>;
}

/** Builds scopes while retaining live document and configuration callbacks. */
export class ScopeBuilder {
  private readonly context: ScopeContext;

  private readonly inputs = new WeakMap<CssDocConfigFile, Map<string, ScopeInputs>>();

  constructor(context: ScopeContext) {
    this.context = context;
  }

  private groupIndex(group: ScopeGroup, configuration: CssDocConfiguration) {
    if (!group.configFile.fileNotFound && !group.configFile.hasErrors) {
      const project = this.context.loadProject(group.configFile, this.context.documentOverrides());
      this.context.reportProjectErrors(group.configFile.filePath, project.messages);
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
    return this.fallbackGroupIndex(group, configuration);
  }

  /** Indexes local files when the group has no usable project configuration. */
  private fallbackGroupIndex(group: ScopeGroup, configuration: CssDocConfiguration) {
    const parse = resolveParser(
      group.files.some((file) => dialectForFilename(file) === "scss")
        ? "scss"
        : group.files.some((file) => dialectForFilename(file) === "less")
          ? "less"
          : "css",
    );
    try {
      return createIndex(group.files.map(this.context.readIndexable).join("\n"), {
        file: group.files.length === 1 ? group.files[0] : undefined,
        configuration,
        parse,
      });
    } catch (error) {
      this.context.console.warn(
        `Cannot index CSS in ${group.dir || "workspace"}: ${String(error)}`,
      );
      return createIndex("", { configuration });
    }
  }

  private groupProviders(group: ScopeGroup): ReturnType<typeof resolveProviders> {
    const options = this.context.optionsFor(group.workspaceRoot);
    try {
      const providers = resolveProviders(group.configFile, {
        expandGlobs: options.providerGlobs,
        circularReferenceMode: options.circularReferenceMode,
      });
      this.context.providerInputs.set(group.configFile.filePath, {
        sourcePaths: providers.sourcePaths,
        complete: providers.complete,
      });
      return providers;
    } catch (error) {
      this.context.console.error(`Cannot resolve providers for ${group.dir}: ${String(error)}`);
      this.context.providerInputs.delete(group.configFile.filePath);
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
          index = createIndex(this.context.readIndexable(file), {
            file,
            configuration,
            parse: resolveParser(dialectForFilename(file)),
          });
          cache.set(file, index);
        } catch (error) {
          this.context.console.warn(`Cannot index ${file}: ${String(error)}`);
          continue;
        }
      }
      yield index;
    }
  }

  private scopeInputs(group: ScopeGroup, reuseInputs: boolean): ScopeInputs {
    const root = group.workspaceRoot ?? "";
    const cached = reuseInputs ? this.inputs.get(group.configFile)?.get(root) : undefined;
    if (cached) return cached;
    this.inputs.get(group.configFile)?.delete(root);
    const configuration = group.configFile.toConfiguration();
    const providers = this.groupProviders(group);
    if (providers.complete) {
      const byRoot = this.inputs.get(group.configFile) ?? new Map<string, ScopeInputs>();
      byRoot.set(root, { configuration, providers });
      this.inputs.set(group.configFile, byRoot);
    }
    return { configuration, providers };
  }

  createScope(group: ScopeGroup, reuseInputs = false): ConfigScope {
    this.context.reportConfigErrors(group.configFile);
    const { configuration, providers } = this.scopeInputs(group, reuseInputs);
    const index = this.groupIndex(group, configuration);
    for (const message of providers.messages) this.context.console.warn(message);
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
      selectorIndexes:
        group.configFile.fileNotFound || group.configFile.hasErrors
          ? undefined
          : (path, source) => this.projectDefinitionIndexes(group, path, source),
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
    const project = this.context.loadProject(group.configFile, this.context.documentOverrides());
    this.context.reportProjectErrors(group.configFile.filePath, project.messages);
    return {
      baseHref: group.configFile.render.baseHref ?? "/",
      extension: ".md",
      view: "author" as const,
      destinations: group.configFile.render.destinations,
      providers: project.providers,
      lookupFor: project.lookupFor,
    };
  }

  private *projectDefinitionIndexes(
    group: ScopeGroup,
    currentPath?: string,
    currentText?: string,
  ): Iterable<CssDocIndex> {
    const overrides = this.context.documentOverrides();
    if (currentPath !== undefined && currentText !== undefined) {
      overrides.set(currentPath, currentText);
    }
    const project = this.context.loadProject(group.configFile, overrides);
    this.context.reportProjectErrors(group.configFile.filePath, project.messages);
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
    const overrides = this.context.documentOverrides();
    if (path) overrides.set(path, source);
    const project = this.context.loadProject(group.configFile, overrides);
    this.context.reportProjectErrors(group.configFile.filePath, project.messages);
    const context = projectLintContext(project, group.configFile, path);
    const siblingIndex = indexFromEntries(
      [...current.entries, ...context.siblingEntries, ...context.providerEntries],
      undefined,
      current.globalPrecedence,
      current.matcher,
    );
    if (context.referenceScopeComplete && context.currentSourceKey === undefined) {
      throw new Error("Complete project lint context must identify its current source.");
    }
    const referenceLookup = context.referenceScopeComplete
      ? replaceReferenceSource(context.referenceLookup, context.currentSourceKey!, current)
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
}
