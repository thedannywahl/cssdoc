import type { CssDocConfiguration, CssDocEntry } from "@cssdoc/core";
import { resolveParser, type CssParse } from "@cssdoc/dialects";
import {
  projectCssWithInterpolations,
  projectionRecordEnds,
  projectionParserKey,
  projectionParser,
  resolveGeneratedRootOffsets,
  resolveInterpolationRanges,
  type EmbeddedHost,
  type EmbeddedOptions,
} from "@cssdoc/embedded";
import { createIndex, type CssDocIndex } from "@cssdoc/index";

import { DocumentCache } from "./document-cache.ts";
import {
  embeddedAuthoringParser,
  embeddedSourceOptions,
  generatedRootResolver,
  stylesheetDialect,
} from "./embedded-authoring.ts";
import type { EmbeddedOptionsCache } from "./embedded-options.ts";
import type { ConfigScope } from "./types.ts";

/** Builds the local index used by inlay hints outside configured project scopes. */
export function indexForInlayHints(
  text: string,
  path: string | undefined,
  languageId: string | undefined,
  scope: ConfigScope,
  cache: EmbeddedOptionsCache,
): CssDocIndex {
  if (!scope.perFileOnly) return scope.index;
  const options = embeddedSourceOptions(text, path, languageId, cache);
  const projection = options ? projectCssWithInterpolations(text, options) : undefined;
  return safeCreateIndex(
    projection?.css ?? text,
    {
      file: path,
      configuration: scope.configuration,
      interpolations:
        projection && options && resolveInterpolationRanges(text, projection, options),
      recordEndOffsets: projection && projectionRecordEnds(projection),
      parse: options
        ? projectionParser(text, options)
        : resolveParser(stylesheetDialect(path, languageId)),
    },
    projection && options ? generatedRootResolver(text, projection, options) : undefined,
  );
}

/** Builds a CSS index and falls back to an empty index on parse failure. */
export function safeCreateIndex(
  text: string,
  options: Parameters<typeof createIndex>[1],
  generatedRoots?: (entries: CssDocEntry[]) => readonly number[],
): CssDocIndex {
  return (
    tryCreateAuthoringIndex(text, options, generatedRoots) ??
    createIndex("", { ...options, interpolations: undefined, recordEndOffsets: undefined })
  );
}

/** Returns no index when an incomplete document can't be parsed. */
function tryParseIndex(
  text: string,
  options: Parameters<typeof createIndex>[1],
): CssDocIndex | undefined {
  try {
    return createIndex(text, options);
  } catch (error) {
    if (
      error instanceof SyntaxError ||
      (error instanceof Error && error.name === "CssSyntaxError")
    ) {
      return undefined;
    }
    throw error;
  }
}

/** Returns no authoring index when an incomplete document can't be parsed. */
export function tryCreateAuthoringIndex(
  text: string,
  options: Parameters<typeof createIndex>[1],
  generatedRoots?: (entries: CssDocEntry[]) => readonly number[],
): CssDocIndex | undefined {
  const index = tryParseIndex(text, options);
  if (!index) return undefined;
  const roots = generatedRoots?.(index.entries) ?? [];
  return roots.length > 0
    ? tryParseIndex(text, { ...options, generatedRootOffsets: roots })
    : index;
}

/** Cached projection and index for one open embedded document. */
interface EmbeddedDocumentAnalysis {
  text: string;
  host: EmbeddedHost;
  configuration: CssDocConfiguration | undefined;
  projection: string;
  parserKey: string;
  generatedRootOffsets: readonly number[];
  index: CssDocIndex;
}

/** Reuses a projected index only while both parsing and generated ownership are unchanged. */
function indexWithRootOwnership(
  initial: CssDocIndex,
  cached: EmbeddedDocumentAnalysis | undefined,
  roots: readonly number[],
  projection: string,
  options: Parameters<typeof createIndex>[1],
  build: typeof createIndex,
): CssDocIndex {
  const previousRoots = initial === cached?.index ? cached.generatedRootOffsets : [];
  return JSON.stringify(roots) === JSON.stringify(previousRoots)
    ? initial
    : build(projection, { ...options, generatedRootOffsets: roots });
}

/** Cache embedded indexes only for open documents, reusing unchanged projections and parser keys. */
export class EmbeddedIndexCache extends DocumentCache<EmbeddedDocumentAnalysis> {
  private readonly build: typeof createIndex;
  private readonly optionsCache?: EmbeddedOptionsCache;

  constructor(build: typeof createIndex, optionsCache?: EmbeddedOptionsCache) {
    super();
    this.build = build;
    this.optionsCache = optionsCache;
  }

  override open(path: string): void {
    super.open(path);
    this.optionsCache?.open(path);
  }

  override close(path: string): void {
    this.optionsCache?.close(path);
    super.close(path);
  }

  /** Builds or reuses the index for a host document. */
  index(
    text: string,
    path: string | undefined,
    host: EmbeddedHost,
    configuration: CssDocConfiguration | undefined,
    options?: EmbeddedOptions,
  ): CssDocIndex {
    const previous = path === undefined ? undefined : this.documents.get(path);
    const cached =
      previous?.host === host && previous.configuration === configuration ? previous : undefined;
    if (cached?.text === text) {
      return cached.index;
    }
    return this.buildEmbeddedIndex(text, path, host, configuration, options, cached);
  }

  /** Builds a host-aware index for a document after cache misses. */
  buildEmbeddedIndex(
    text: string,
    path: string | undefined,
    host: EmbeddedHost,
    configuration: CssDocConfiguration | undefined,
    options?: EmbeddedOptions,
    cached?: EmbeddedDocumentAnalysis,
  ): CssDocIndex {
    const embeddedOptions = { ...options, host };
    const projection = projectCssWithInterpolations(text, embeddedOptions);
    const interpolations = resolveInterpolationRanges(text, projection, embeddedOptions);
    const recordEndOffsets = projectionRecordEnds(projection);
    const parserKey = JSON.stringify([
      projectionParserKey(text, embeddedOptions),
      interpolations,
      recordEndOffsets,
    ]);
    let parser: CssParse | undefined;
    const buildOptions = {
      file: path,
      configuration,
      parse: (css: string) =>
        (parser ??= embeddedAuthoringParser(text, host, projection.css, embeddedOptions))(css),
      interpolations,
      recordEndOffsets,
    };
    const initial =
      cached?.projection === projection.css && cached.parserKey === parserKey
        ? cached.index
        : this.build(projection.css, buildOptions);
    const roots = resolveGeneratedRootOffsets(text, projection, initial.entries, embeddedOptions);
    const index = indexWithRootOwnership(
      initial,
      cached,
      roots,
      projection.css,
      buildOptions,
      this.build,
    );
    if (path !== undefined && this.documents.has(path)) {
      this.documents.set(path, {
        text,
        host,
        configuration,
        projection: projection.css,
        parserKey,
        generatedRootOffsets: roots,
        index,
      });
    }
    return index;
  }
}
