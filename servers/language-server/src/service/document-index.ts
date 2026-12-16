import type { CssDocConfiguration, CssDocEntry, CssInterpolationRange } from "@cssdoc/core";
import type { CssDialect, CssParse } from "@cssdoc/dialects";
import { createIndex, cssValueSites, type CssDocIndex, type CssValueSites } from "@cssdoc/index";

import { DocumentCache } from "./document-cache.ts";

/** Cached index and declaration-value analysis for one open document. */
interface DocumentAnalysis {
  key: string;
  configuration: CssDocConfiguration | undefined;
  index: CssDocIndex;
  valueSites: CssValueSites;
}

/** Reuses source-local diagnostic analysis only while a document is open. */
export class DocumentIndexCache extends DocumentCache<DocumentAnalysis> {
  index(
    text: string,
    path: string | undefined,
    dialect: CssDialect,
    configuration: CssDocConfiguration | undefined,
    parse: CssParse,
    cacheKey: string,
    interpolations?: readonly CssInterpolationRange[],
    recordEndOffsets?: readonly number[],
    generatedRoots?: (entries: CssDocEntry[]) => readonly number[],
  ): { index: CssDocIndex; valueSites: CssValueSites } {
    const cached = path === undefined ? undefined : this.documents.get(path);
    const key = JSON.stringify([text, dialect, cacheKey, interpolations, recordEndOffsets]);
    if (cached?.key === key && cached.configuration === configuration) return cached;
    let root: ReturnType<CssParse> | undefined;
    const parseOnce: CssParse = (input) =>
      input === text ? (root ??= parse(input)) : parse(input);
    const options = {
      configuration,
      parse: parseOnce,
      interpolations,
      recordEndOffsets,
    };
    let index = createIndex(text, options);
    const roots = generatedRoots?.(index.entries) ?? [];
    if (roots.length > 0) index = createIndex(text, { ...options, generatedRootOffsets: roots });
    const valueSites = cssValueSites(text, { parse: parseOnce, interpolations });
    if (path !== undefined && this.documents.has(path)) {
      this.documents.set(path, { key, configuration, index, valueSites });
    }
    return { index, valueSites };
  }
}
