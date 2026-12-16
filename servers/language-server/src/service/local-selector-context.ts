import { basename } from "node:path";

import { isPortableSourceKey } from "@cssdoc/core";
import {
  assertRecordIdentities,
  projectCssWithInterpolations,
  projectionRecordEnds,
  resolveInterpolationRanges,
} from "@cssdoc/embedded";
import { CssDocIndex } from "@cssdoc/index";
import { selectorContextTarget, type SelectorContextTarget } from "@cssdoc/providers";

import { embeddedAuthoringParser, generatedRootResolver } from "./embedded-authoring.ts";
import { tryCreateAuthoringIndex } from "./embedded-index.ts";
import type { EmbeddedOptionsCache } from "./embedded-options.ts";
import type { ConfigScope } from "./types.ts";

/** Resolves same-file references when no project index owns the current source. */
export function localSelectorTarget(
  text: string,
  offset: number,
  path: string,
  scope: ConfigScope,
  cache: EmbeddedOptionsCache,
): SelectorContextTarget | undefined {
  const sourceKey = basename(path);
  if (!isPortableSourceKey(sourceKey)) return undefined;
  const options = { ...cache.forSource(text, path, "js").options, host: "js" as const };
  if (!options.applyLocalSelectorContexts) return undefined;
  const projection = projectCssWithInterpolations(text, options);
  const index = tryCreateAuthoringIndex(
    projection.css,
    {
      file: sourceKey,
      configuration: scope.configuration,
      parse: embeddedAuthoringParser(text, "js", projection.css, options),
      interpolations: resolveInterpolationRanges(text, projection, options),
      recordEndOffsets: projectionRecordEnds(projection),
    },
    generatedRootResolver(text, projection, options),
  );
  if (!index) return undefined;
  const identities = index.entries.map((entry) => ({
    ...entry,
    source: entry.source && { ...entry.source },
  }));
  const annotated = options.applyTemplateMetadata
    ? options.applyTemplateMetadata(text, projection, index.entries)
    : index.entries;
  assertRecordIdentities(identities, annotated);
  const entries = options.applyLocalSelectorContexts(
    text,
    projection,
    annotated,
    sourceKey,
    options,
  );
  assertRecordIdentities(identities, entries);
  const resolved = new CssDocIndex(
    index.records.map((record, position) => ({ ...record, entry: entries[position] })),
    path,
    index.matcher,
    index.customPropertyValues,
    index.globalPrecedence,
    [...index.releaseStages],
  );
  return selectorContextTarget(resolved, offset, [resolved]);
}
