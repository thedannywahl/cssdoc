import {
  type NamedRegExp,
  CSSDOC_LEADING_TAG,
  LINE_ENDING,
  CARRIAGE_RETURN_CHAR,
  LINE_FEED_CHAR,
} from "@cssdoc/regex";

import { blockSourceRange, type DocCommentBlock } from "../blocks.ts";
import type { CssDocConfiguration } from "../configuration.ts";
import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import { privateHeaderMarkers } from "../inline.ts";
import type { CssDocReference } from "../reference.ts";
import { analyzeDocCommentHeader } from "../structure-boundaries.ts";

/** A source-preserving inline link resolved in its original project context. */
export interface CssDocProseLink {
  /** Inclusive UTF-16 offset of the tag within its prose text. */
  start: number;
  /** Exclusive UTF-16 offset of the tag within its prose text. */
  end: number;
  /** Authored label or target display name. */
  label: string;
  /** Portable reference or URL; output-specific hrefs aren't stored. */
  target: CssDocReference | { url: string };
  /** Resolution outcome. */
  status: "resolved" | "missing" | "ambiguous" | "unavailable";
}

/** Reuses the shared pattern for block-tag names. */
const TAG: typeof CSSDOC_LEADING_TAG = CSSDOC_LEADING_TAG;
/** Reuses the shared pattern for line endings in comment text. */
const ENDING: RegExp = LINE_ENDING;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures the first header word used as a remark kind. */
const FIRST_WORD = /^[ \t]*(?<word>[^\s{]+)/u as NamedRegExp<
  LocalCaptureNames["prose/shared.FIRST_WORD"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Source-preserving prose extracted from a doc-comment block. */
export interface DocCommentProse {
  /** Canonical block-tag name without `@`. */
  tag: string;
  /** Authored header before the prose divider. */
  header: string;
  /** Framing-free authored prose. */
  text: string;
  /** Effective interpretation; lite always uses plain. */
  mode: "plain" | "markdown";
  /** Inline links resolved against the prose's original scope. */
  links?: CssDocProseLink[];
  /** Remark kind, if present. */
  remarkKind?: string;
  /** Whether the configured remark-kind policy enables this occurrence. */
  enabled?: boolean;
  /** Whether the prose is private. */
  private?: boolean;
  /** Original record and file when this prose was inherited through `@extends`. */
  inheritedFrom?: {
    /** Canonical name of the record that authored this prose. */
    name: string;
    /** Optional source file where it was authored. */
    file?: string;
    /** Provider containing the source record, when it isn't in the workspace. */
    providerId?: string;
  };
  /** Model field populated by this occurrence, when it is the effective value. */
  field?: "summary" | "remarks";
  /** Index into the record's examples, for example prose. */
  exampleIndex?: number;
  /** UTF-16 range relative to the original comment. */
  span: {
    /** Inclusive UTF-16 offset of the prose in the original comment. */
    start: number;
    /** Exclusive UTF-16 offset of the prose in the original comment. */
    end: number;
  };
}

/** Computes the prose range in a block while preserving source line endings. */
function proseRange(
  raw: string,
  block: DocCommentBlock,
  tag: string,
  firstLine: string,
  lineEnd: number,
  proseStart: number,
): { start: number; end: number } {
  let end = tag === "structure" ? firstLine.length : block.text.length;
  if (block.text[end - 1] === CARRIAGE_RETURN_CHAR) {
    const last = blockSourceRange(block, end - 1, end);
    if (raw[last.end] === LINE_FEED_CHAR) end--;
  }
  let start = proseStart;
  if (start === firstLine.length && lineEnd >= 0 && start < end) {
    const ending = ENDING.exec(block.text.slice(start));
    if (ending?.index === 0) start += Math.min(ending[0].length, end - start);
  }
  return { start, end };
}

/** Holds the parsed first-line header and prose offsets for one block. */
interface ProseHeader {
  firstLine: string;
  lineEnd: number;
  proseStart: number;
  header: string;
  remarkKind?: string;
}

/** Reads the optional kind and privacy marker before undivided remark prose. */
function undividedRemarkHeader(
  firstLine: string,
  lineEnd: number,
  tagLength: number,
  configuration: CssDocConfiguration,
): ProseHeader {
  const skipSpace = (offset: number): number => {
    let position = offset;
    while (firstLine[position] === " " || firstLine[position] === "\t") position++;
    return position;
  };
  let start = skipSpace(tagLength);
  const word = FIRST_WORD.exec(firstLine.slice(start))?.groups.word;
  const remarkKind = word && configuration.isRemarkKindKnown(word) ? word : undefined;
  start = skipSpace(start + (remarkKind?.length ?? 0));
  const marker = privateHeaderMarkers(firstLine.slice(start), configuration)[0];
  if (marker?.start === 0) start = skipSpace(start + marker.end);
  return {
    firstLine,
    lineEnd,
    proseStart: start,
    header: firstLine.slice(0, start),
    ...(remarkKind ? { remarkKind } : {}),
  };
}

/** Parses the tag header, description divider, and optional remark kind. */
function proseHeader(
  block: DocCommentBlock,
  tag: string,
  tagLength: number,
  configuration: CssDocConfiguration,
): ProseHeader | undefined {
  const lineEnd = block.text.search(ENDING);
  let firstLine = block.text.slice(0, lineEnd < 0 ? undefined : lineEnd);
  if (lineEnd >= 0 && firstLine.endsWith(CARRIAGE_RETURN_CHAR)) firstLine = firstLine.slice(0, -1);
  const ranges = block.header ?? analyzeDocCommentHeader(firstLine, tagLength);
  if (!ranges) {
    return tag === "remarks"
      ? undividedRemarkHeader(firstLine, lineEnd, tagLength, configuration)
      : undefined;
  }
  const { proseStart } = ranges;
  const header = firstLine.slice(0, ranges.dividerStart);
  const remarkKind =
    tag === "remarks" ? FIRST_WORD.exec(header.slice(tagLength))?.groups.word : undefined;
  return { firstLine, lineEnd, proseStart, header, ...(remarkKind ? { remarkKind } : {}) };
}

/** Builds one source-mapped prose item from a block and its parsed header. */
function proseBody(
  raw: string,
  block: DocCommentBlock,
  tag: string,
  tagLength: number,
  exampleIndex: number | undefined,
  configuration: CssDocConfiguration,
): DocCommentProse | undefined {
  const parsedHeader = proseHeader(block, tag, tagLength, configuration);
  if (!parsedHeader) return undefined;
  const { firstLine, lineEnd, proseStart, header, remarkKind } = parsedHeader;
  const { start, end } = proseRange(raw, block, tag, firstLine, lineEnd, proseStart);
  return {
    tag,
    header,
    text: block.text.slice(start, end),
    mode: "plain",
    ...(remarkKind ? { remarkKind, enabled: configuration.isRemarkKindEnabled(remarkKind) } : {}),
    ...(privateHeaderMarkers(header, configuration).length > 0 ||
    tag === "todo" ||
    (remarkKind !== undefined && configuration.remarkVisibilityFor(remarkKind) === "private")
      ? { private: true }
      : {}),
    ...(exampleIndex === undefined ? {} : { exampleIndex }),
    span: blockSourceRange(block, start, end),
  };
}

/**
 * Collect prose after explicit dividers without changing block ownership.
 *
 * @param raw - Original doc comment.
 * @param blocks - Source-mapped blocks from the shared scanner.
 * @param configuration - Active tag vocabulary.
 * @returns Prose bodies in source order, initially interpreted as plain.
 */
export function collectProse(
  raw: string,
  blocks: readonly DocCommentBlock[],
  configuration: CssDocConfiguration,
): DocCommentProse[] {
  const result: DocCommentProse[] = [];
  let examples = 0;
  for (const block of blocks) {
    const tagMatch = TAG.exec(block.text);
    if (!tagMatch) continue;
    const definition = configuration.tryGetTagDefinition(tagMatch[1]);
    if (
      !definition ||
      !configuration.isTagSupported(definition) ||
      definition.syntaxKind === "inline"
    ) {
      continue;
    }
    const exampleIndex = definition.canonicalName === "example" ? examples++ : undefined;
    const prose = proseBody(
      raw,
      block,
      definition.canonicalName,
      tagMatch[0].length,
      exampleIndex,
      configuration,
    );
    if (prose) result.push(prose);
  }
  return result;
}
