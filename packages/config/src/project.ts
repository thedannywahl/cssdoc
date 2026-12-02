import {
  CssDocIndex,
  mergeProjectInheritance,
  resolveEntryProseLinks,
  type EntryLinkDiagnostic,
  type PublicProseContext,
  type RecordInfo,
  type ReferenceLookup,
  type ReferenceSource,
} from "@cssdoc/index";

import type { CssDocConfigFile } from "./CssDocConfigFile.ts";
import {
  createProjectInputLoader,
  loadProjectInputs,
  type ProjectInputs,
} from "./project-inputs.ts";

/** Project records, resolution outcomes, and the original source contexts for their prose. */
export interface CssDocProject extends ProjectInputs {
  /** Link syntax errors in workspace records. */
  linkErrors: ReadonlyArray<EntryLinkDiagnostic & { record: RecordInfo }>;
  /** Lookup appropriate to a prose body's original author. */
  lookupFor: (context: PublicProseContext) => ReferenceLookup;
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
 * Load and resolve a project's authoring model.
 *
 * The returned records include private content. Apply public projection before emitting them.
 *
 * @param config - Governing configuration.
 * @returns Resolved source indexes, statuses, and source-aware lookup.
 * @throws If project discovery fails or provider provenance can't be mapped safely.
 */
export function loadProject(config: CssDocConfigFile): CssDocProject {
  return resolveProject(config, loadProjectInputs(config));
}

/**
 * Create a project loader that reuses unchanged source parses.
 *
 * Discovery, provider resolution, and cross-source resolution are rerun for each call. Optional
 * source overrides use absolute paths, apply only to discovered sources, and aren't cached.
 * Callers should reload the config after its file or any inherited layer changes.
 *
 * @returns A loader whose bounded cache is private to the caller.
 */
export function createProjectLoader(): (
  config: CssDocConfigFile,
  overrides?: ReadonlyMap<string, string>,
) => CssDocProject {
  const loadInputs = createProjectInputLoader();
  return (config, overrides) => resolveProject(config, loadInputs(config, overrides));
}

/** Resolves inheritance and links for independently indexed project inputs. */
function resolveProject(config: CssDocConfigFile, inputs: ProjectInputs): CssDocProject {
  const configuration = config.toConfiguration();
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
  let workspace = { ...inputs.workspace, sources };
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
  return { ...inputs, workspace, linkErrors, lookupFor };
}
