import type { CssDocEntry } from "@cssdoc/core";
import type { CssProjection, EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { createEstreeInterpolationResolver } from "./index.ts";
import { createEstreeJavaScriptScanner } from "./javascript-scanner.ts";
import { findEstreeRecordExports } from "./record-exports.ts";
import { findEstreeRecordImports, type EstreeRecordImport } from "./record-imports.ts";
import { withEstreeRecordMetadata } from "./record-metadata.ts";
import { findEstreeCompositionReferences } from "./record-references.ts";
import { withEstreeSelectorContexts } from "./selector-contexts.ts";
import { standaloneReferences, statementReferences } from "./standalone-references.ts";
import { createEstreeUndocumentedSelectorResolver } from "./undocumented-references.ts";

/** Template facts derived from one parsed host source, before module resolution. */
export interface EstreeTemplateEvidence {
  /** Imported selectors and standalone statements attributed to their records. */
  imports: Array<EstreeRecordImport & { context: "selector" | "statement" }>;
  /** Same-file documented compositions used as standalone statements. */
  compositions: ReturnType<typeof findEstreeCompositionReferences>;
  /** Names and records exported by documented templates. */
  exports: Array<{
    exportedName: string;
    entry: CssDocEntry;
    kind: "component" | "composition";
  }>;
}

/** Parser result needed for template scanning and interpolation resolution. */
interface ParsedHost {
  program: EstreeProgram;
  comments: readonly unknown[];
}

/** Classifies only imports in complete selector or standalone statement positions. */
function classifiedImports(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
  options: EmbeddedOptions,
): EstreeTemplateEvidence["imports"] {
  const references = findEstreeRecordImports(source, projection, program, entries);
  const selectors = standaloneReferences(source, projection, options, references).map(
    (reference) => ({ ...reference, context: "selector" as const }),
  );
  const statements = statementReferences(projection, references).map((reference) => ({
    ...reference,
    context: "statement" as const,
  }));
  return [...selectors, ...statements].sort((a, b) => a.start - b.start);
}

/** Parser-backed embedded options and access to their shared ESTree program. */
export interface EstreeHostOptions extends Required<
  Pick<
    EmbeddedOptions,
    "scanJavaScript" | "resolveInterpolations" | "findUndocumentedSelectorReferences"
  >
> {
  /** Parse this exact source or reuse its last successful program. */
  getProgram: (source: string) => EstreeProgram;
  /** Derive unresolved template facts from this source and its parsed records. */
  analyzeTemplates: (
    source: string,
    projection: CssProjection,
    entries: readonly CssDocEntry[],
    options: EmbeddedOptions,
  ) => EstreeTemplateEvidence;
  /** Attach syntactic host binding metadata to records owned by named templates. */
  applyTemplateMetadata: (
    source: string,
    projection: CssProjection,
    entries: readonly CssDocEntry[],
  ) => CssDocEntry[];
  /** Attach unambiguous same-file selector contexts to the supplied source records. */
  applyLocalSelectorContexts: (
    source: string,
    projection: CssProjection,
    entries: readonly CssDocEntry[],
    sourceKey: string,
    options: EmbeddedOptions,
  ) => CssDocEntry[];
}

/** Creates matching scanner and resolver callbacks with a one-source parser cache. */
export function createHostAdapter(parse: (source: string) => ParsedHost): EstreeHostOptions {
  let cachedSource: string | undefined;
  let cached:
    | (Required<Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">> & {
        program: EstreeProgram;
      })
    | undefined;
  const callbacks = (source: string) => {
    if (source !== cachedSource || !cached) {
      const { program, comments } = parse(source);
      cached = {
        program,
        scanJavaScript: createEstreeJavaScriptScanner(program, comments),
        resolveInterpolations: createEstreeInterpolationResolver(program),
      };
      cachedSource = source;
    }
    return cached;
  };
  return {
    getProgram: (source) => callbacks(source).program,
    applyTemplateMetadata: (source, projection, entries) =>
      withEstreeRecordMetadata(source, projection, callbacks(source).program, entries),
    findUndocumentedSelectorReferences: (source, projection, entries, options) =>
      createEstreeUndocumentedSelectorResolver(callbacks(source).program)(
        source,
        projection,
        entries,
        options,
      ),
    applyLocalSelectorContexts: (source, projection, entries, sourceKey, options) =>
      withEstreeSelectorContexts(
        source,
        projection,
        callbacks(source).program,
        entries,
        sourceKey,
        options,
      ),
    analyzeTemplates: (source, projection, entries, options) => {
      const { program } = callbacks(source);
      return {
        imports: classifiedImports(source, projection, program, entries, options),
        compositions: findEstreeCompositionReferences(source, projection, program, entries),
        exports: findEstreeRecordExports(source, projection, program, entries).map(
          ({ exportedName, entry, template }) => ({ exportedName, entry, kind: template.kind }),
        ),
      };
    },
    scanJavaScript: (source, tags) => callbacks(source).scanJavaScript(source, tags),
    resolveInterpolations: (source, projection) =>
      callbacks(source).resolveInterpolations(source, projection),
  };
}
