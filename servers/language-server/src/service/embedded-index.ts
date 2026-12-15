import type { CssDocConfiguration } from "@cssdoc/core";
import {
  projectCssWithInterpolations,
  projectionRecordEnds,
  projectionParserKey,
  type EmbeddedHost,
} from "@cssdoc/embedded";
import { createIndex, type CssDocIndex } from "@cssdoc/index";

import { DocumentCache } from "./document-cache.ts";
import { embeddedAuthoringParser } from "./embedded-authoring.ts";

/** Builds a CSS index and falls back to an empty index on parse failure. */
export function safeCreateIndex(
  text: string,
  options: Parameters<typeof createIndex>[1],
): CssDocIndex {
  try {
    return createIndex(text, options);
  } catch {
    return createIndex("", { ...options, interpolations: undefined, recordEndOffsets: undefined });
  }
}

/** Returns no authoring index when an incomplete document can't be parsed. */
export function tryCreateAuthoringIndex(
  text: string,
  options: Parameters<typeof createIndex>[1],
): CssDocIndex | undefined {
  try {
    return createIndex(text, options);
  } catch {
    return undefined;
  }
}

/** Cached projection and index for one open embedded document. */
interface EmbeddedDocumentAnalysis {
  text: string;
  host: EmbeddedHost;
  configuration: CssDocConfiguration | undefined;
  projection: string;
  parserKey: string;
  index: CssDocIndex;
}

/** Cache embedded indexes only for open documents, reusing unchanged projections and parser keys. */
export class EmbeddedIndexCache extends DocumentCache<EmbeddedDocumentAnalysis> {
  private readonly build: typeof createIndex;

  constructor(build: typeof createIndex) {
    super();
    this.build = build;
  }

  /** Builds or reuses the index for a host document. */
  index(
    text: string,
    path: string | undefined,
    host: EmbeddedHost,
    configuration: CssDocConfiguration | undefined,
  ): CssDocIndex {
    const previous = path === undefined ? undefined : this.documents.get(path);
    const cached =
      previous?.host === host && previous.configuration === configuration ? previous : undefined;
    if (cached?.text === text) {
      return cached.index;
    }
    const projection = projectCssWithInterpolations(text, { host });
    const recordEndOffsets = projectionRecordEnds(projection);
    const parserKey = JSON.stringify([
      projectionParserKey(text, { host }),
      projection.interpolations,
      recordEndOffsets,
    ]);
    const index =
      cached?.projection === projection.css && cached.parserKey === parserKey
        ? cached.index
        : this.build(projection.css, {
            file: path,
            configuration,
            parse: embeddedAuthoringParser(text, host, projection.css),
            interpolations: projection.interpolations,
            recordEndOffsets,
          });
    if (path !== undefined && this.documents.has(path)) {
      this.documents.set(path, {
        text,
        host,
        configuration,
        projection: projection.css,
        parserKey,
        index,
      });
    }
    return index;
  }
}
