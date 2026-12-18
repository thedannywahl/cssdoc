import type { CssDocEntry } from "@cssdoc/core";

import type { EmbeddedHost } from "./host-types.ts";
import type { CssProjection, InterpolationResolver } from "./interpolation-ranges.ts";
import type { JavaScriptCssScanner } from "./javascript-scanner.ts";
import type { RecordMetadataResolver } from "./record-metadata.ts";

/** Options for extraction and projection. */
export interface EmbeddedOptions {
  /** Which host scanner to run. `"auto"` (default) picks by filename, else runs all. */
  host?: EmbeddedHost | "auto";
  /** The source's filename, used by `host: "auto"` to choose a scanner. */
  filename?: string;
  /** JS tag identifiers that introduce a CSS template. Defaults to the common CSS-in-JS set. */
  tags?: readonly string[];
  /** Resolve scanner-detected interpolations without changing projected CSS or source offsets. */
  resolveInterpolations?: InterpolationResolver;
  /** Optional parser-backed scanner for a complete JavaScript host source. */
  scanJavaScript?: JavaScriptCssScanner;
  /** Attach host binding metadata without changing parsed record identities. */
  applyTemplateMetadata?: RecordMetadataResolver;
  /** Find proven references to undocumented local component templates. */
  findUndocumentedSelectorReferences?: UndocumentedSelectorReferenceResolver;
}

/** A selector interpolation targeting an undocumented local component template. */
export interface UndocumentedSelectorReference {
  /** Local name of the referenced component template. */
  name: string;
  /** Inclusive UTF-16 source offset. */
  start: number;
  /** Exclusive UTF-16 source offset. */
  end: number;
}

/** Derive host evidence without exposing parser-specific syntax trees. */
export type UndocumentedSelectorReferenceResolver = (
  source: string,
  projection: CssProjection,
  entries: readonly CssDocEntry[],
  options: EmbeddedOptions,
) => readonly UndocumentedSelectorReference[];
