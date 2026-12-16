import { dirname, resolve } from "node:path";

import type { CssDocConfiguration, CssDocEntry } from "@cssdoc/core";
import {
  CssDocIndex,
  mergeProjectInheritance,
  resolveMembershipEntries,
  resolveEntryProseLinks,
  type EntryLinkDiagnostic,
  type PublicProseContext,
  type RecordInfo,
  type ReferenceLookup,
  type ReferenceSource,
  type TemplateModuleResolver,
} from "@cssdoc/index";

import type { CssDocConfigFile } from "../CssDocConfigFile.ts";
import {
  createProjectInputLoader,
  loadProjectInputs,
  type ProjectEmbeddedOptions,
  type ProjectInputs,
} from "./inputs.ts";

/** Host-specific embedded parsing options for project sources. */
export interface ProjectParsingOptions {
  /** Select options for a source path; results must depend only on that path and source text. */
  embedded?: ProjectEmbeddedOptions;
  /** Resolve a host module specifier to a portable source key; defaults to relative lookup. */
  resolveTemplateModule?: TemplateModuleResolver;
}

/** Project records, resolution outcomes, and the original source contexts for their prose. */
export interface CssDocProject extends ProjectInputs {
  /** Configuration used to parse and resolve the project's source files. */
  configuration: CssDocConfiguration;
  /** Link syntax errors in workspace records. */
  linkErrors: ReadonlyArray<EntryLinkDiagnostic & { record: RecordInfo }>;
  /** Lookup appropriate to a prose body's original author. */
  lookupFor: (context: PublicProseContext) => ReferenceLookup;
}

/** Project inputs used to lint one source against its siblings and providers. */
export interface ProjectLintContext {
  /** Source and provider scopes used for reference resolution. */
  referenceLookup: ReferenceLookup;
  /** Portable key of the current source when it is included in the project lookup. */
  currentSourceKey?: string;
  /** Other project records visible to relationship checks. */
  siblingEntries: readonly CssDocEntry[];
  /** Provider records visible to relationship checks. */
  providerEntries: readonly CssDocEntry[];
  /** False when the current source isn't fully represented in the project lookup. */
  referenceScopeComplete: boolean;
}

/**
 * Select project context for a linted file, excluding its own records from sibling entries.
 *
 * Set `completeSource` to false for partial embedded fragments that can't replace a whole host file.
 *
 * @param project - Project resolved with the current source override when available.
 * @param config - Governing configuration.
 * @param file - Absolute source filename, when available.
 * @param completeSource - Whether the project index represents the whole current source.
 * @returns Inputs for the shared lint pipeline.
 */
export function projectLintContext(
  project: CssDocProject,
  config: CssDocConfigFile,
  file: string | undefined,
  completeSource = true,
): ProjectLintContext {
  const root = dirname(config.filePath);
  const isCurrent = (source: ReferenceSource): boolean =>
    file !== undefined &&
    source.sourceKey !== undefined &&
    resolve(root, source.sourceKey) === resolve(file);
  const current = project.workspace.sources.find(isCurrent);
  const complete = completeSource && current !== undefined;
  const sources = complete
    ? project.workspace.sources
    : project.workspace.sources.filter((source) => !isCurrent(source));
  return {
    ...(current?.sourceKey === undefined ? {} : { currentSourceKey: current.sourceKey }),
    referenceLookup: {
      providers: project.providers,
      workspace: {
        ...project.workspace,
        sources,
        complete: project.workspace.complete && complete,
      },
    },
    siblingEntries: sources
      .filter((source) => !isCurrent(source))
      .flatMap((source) => source.index.entries),
    providerEntries: [...project.providers.values()].flatMap((scope) =>
      scope.sources.flatMap((source) => source.index.entries),
    ),
    referenceScopeComplete: complete,
  };
}

/** Copies one source index while preserving source spans, matcher, and CSS facts. */
function copySource(source: ReferenceSource, records: RecordInfo[]): ReferenceSource {
  const { index } = source;
  return {
    ...source,
    index: new CssDocIndex(
      records,
      index.file,
      index.matcher,
      index.customPropertyValues,
      index.globalPrecedence,
      [...index.releaseStages],
    ),
  };
}

/**
 * Load the project's authoring records and resolve cross-source prose and relationships.
 *
 * Source discovery uses the effective config directory and sources list. Provider availability is
 * retained; inheritance, membership, and inline links use their original source scopes. Records
 * include private content. Pass the project to an emitter for visibility-aware publication instead
 * of extracting arrays and losing lookupFor. Check messages/completeness before using partial results.
 *
 * @param config - Governing configuration loaded through CssDocConfigFile.
 * @param options - Optional parser, template-module resolver, and modifier precedence overrides.
 * @returns Source/provider indexes, effective configuration, loading/link diagnostics, and lookupFor.
 * @throws If discovery or safe provenance mapping fails. Other loading errors may be returned in
 * messages; output adapters reject such incomplete projects.
 *
 * @example
 * ```ts
 * import { CssDocConfigFile, loadProject } from "@cssdoc/config";
 * const project = loadProject(CssDocConfigFile.loadFile("cssdoc.json"));
 * console.log(project.messages);
 * ```
 */
export function loadProject(
  config: CssDocConfigFile,
  options: ProjectParsingOptions & { globalPrecedence?: "base" | "global" } = {},
): CssDocProject {
  const configuration = config.toConfiguration();
  if (options.globalPrecedence !== undefined) {
    configuration.setGlobalPrecedence(options.globalPrecedence);
  }
  return resolveProject(
    config,
    loadProjectInputs(config, configuration, options.embedded, options.resolveTemplateModule),
    configuration,
  );
}

/**
 * Create a project loader that reuses unchanged source parses.
 *
 * Discovery, provider resolution, inheritance, and prose resolution are rerun for each call.
 * Default template links are cached for the current project; custom module resolvers run again
 * on every call. Switching configurations releases the previous project's cached sources. Optional
 * source overrides use absolute paths and apply only to
 * discovered sources. Call `forgetOverride` when a live source closes to release its cached text
 * and index.
 * Callers should reload the config after its file or any inherited layer changes.
 *
 * @returns A loader whose current-project cache is private to the caller.
 */
export function createProjectLoader(options: ProjectParsingOptions = {}): ProjectLoader {
  const loadInputs = createProjectInputLoader(options.embedded, options.resolveTemplateModule);
  const load: ProjectLoader = (config, overrides) =>
    resolveProject(config, loadInputs(config, overrides));
  load.forgetOverride = loadInputs.forgetOverride;
  return load;
}

/** A project loader with explicit cleanup for cached live document overrides. */
export interface ProjectLoader {
  (config: CssDocConfigFile, overrides?: ReadonlyMap<string, string>): CssDocProject;
  /** Release one cached override when its document closes. */
  forgetOverride: (path: string) => void;
}

/** Resolves inheritance and links for independently indexed project inputs. */
function resolveProject(
  config: CssDocConfigFile,
  inputs: ProjectInputs,
  configuration = config.toConfiguration(),
): CssDocProject {
  const merged = mergeProjectInheritance(inputs, configuration);
  const sources = inputs.workspace.sources.map((source) => {
    const records = source.index.records.map((record) => {
      const result = merged.get(record);
      if (!result) throw new Error(`Missing inheritance result for "${record.entry.name}".`);
      const copy = {
        ...record,
        entry: record.entry.extends?.trim()
          ? { ...result.entry, inheritance: { status: result.resolution.status } }
          : result.entry,
      };
      return copy;
    });
    return copySource(source, records);
  });
  let workspace: ReferenceLookup["workspace"] = { ...inputs.workspace, sources };
  const lookupFor = (context: PublicProseContext): ReferenceLookup => {
    if (context.inheritedFromProvider) {
      return {
        workspace: inputs.providers.get(context.inheritedFromProvider) ?? {
          complete: false,
          sources: [],
        },
      };
    }
    return { workspace, providers: inputs.providers };
  };
  const linkErrors: Array<EntryLinkDiagnostic & { record: RecordInfo }> = [];
  const resolvedSources = sources.map((source) => {
    const records = source.index.records.map((record) => {
      const result = resolveEntryProseLinks(record.entry, lookupFor, configuration);
      const copy = { ...record, entry: result.entry };
      linkErrors.push(...result.invalid.map((diagnostic) => ({ ...diagnostic, record: copy })));
      return copy;
    });
    return copySource(source, records);
  });
  workspace = { ...workspace, sources: resolvedSources };
  workspace = resolveProjectMembership(workspace, inputs.providers, config.membership);
  return { ...inputs, workspace, configuration, linkErrors, lookupFor };
}

/** Applies resolved membership entries to each indexed project source. */
function resolveProjectMembership(
  workspace: ReferenceLookup["workspace"],
  providers: ReferenceLookup["providers"],
  policy: CssDocConfigFile["membership"],
): ReferenceLookup["workspace"] {
  const membership = resolveMembershipEntries({ workspace, providers }, policy);
  return {
    ...workspace,
    sources: workspace.sources.map((source) =>
      copySource(
        source,
        source.index.records.map((record) => {
          const entry = membership.get(record);
          if (!entry) throw new Error(`Missing membership entry for "${record.entry.name}".`);
          return { ...record, entry };
        }),
      ),
    ),
  };
}
