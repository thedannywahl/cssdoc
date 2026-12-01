import {
  type NamedRegExp,
  LINE_ENDING,
  AT_CHAR,
  BACKSLASH_CHAR,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  PAREN_CLOSE_CHAR,
  PAREN_OPEN_CHAR,
  PIPE_CHAR,
} from "@cssdoc/regex";
import { CSSDOC_TAGS } from "@cssdoc/spec";

import { fenceContinues, scanCodeBoundaryLine, type CodeBoundaryState } from "./code-boundaries.ts";
import {
  CssDocConfiguration,
  type CssDocTagDefinition,
  type CssDocInlineMetadataOptions,
} from "./configuration.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { safeProseUrl } from "./prose-url.ts";
import {
  consumeCssLexical,
  startCssQuoteOrComment,
  type CssLexicalState,
} from "./structure-boundaries.ts";
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches an inline tag name and captures it for the generated contract. */
const NAME = /^(?<name>[A-Za-z][\w-]*)(?=\s|\}|$)/u as NamedRegExp<
  LocalCaptureNames["inline.NAME"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Block-tag names that also have a scoped header-metadata form in 1.0. */
const HEADER_METADATA_BLOCK_TAGS: ReadonlySet<string> = new Set([
  "alias",
  "deprecated",
  "global",
  "interaction",
]);
/** Inline-tag names that the canonical vocabulary restricts to block headers. */
const HEADER_ONLY_METADATA_TAGS: ReadonlySet<string> = new Set(
  CSSDOC_TAGS.filter(({ headerOnly }) => headerOnly).map(({ name }) => name),
);
/** A recognized inline tag, with UTF-16 offsets relative to the scanned text. */
export interface InlineTag {
  /** Inclusive offset of the opening brace. */
  start: number;
  /** Exclusive offset of the closing brace, or the end of incomplete input. */
  end: number;
  /** Exclusive offset of the tag name, including its at sign. */
  nameEnd: number;
  /** Canonical tag name, without the at sign. */
  tag: string;
  /** Whether the closing brace was found. */
  closed: boolean;
  /** Offset of the top-level link label separator, when present. */
  separator?: number;
  /** Configured metadata grammar when this is a custom inline tag in a header. */
  metadata?: CssDocInlineMetadataOptions;
}

/** An inline-tag-shaped token, whether or not its name is registered. */
export interface InlineTagCandidate {
  /** Inclusive offset of the opening brace. */
  start: number;
  /** Exclusive offset of the closing brace, or the end of incomplete input. */
  end: number;
  /** Exclusive offset of the tag name, including its at sign. */
  nameEnd: number;
  /** Authored tag name, without the at sign. */
  name: string;
  /** Whether the closing brace was found. */
  closed: boolean;
}

/** A parsed link, or an explicit reason its syntax cannot be interpreted. */
export type InlineLinkResult =
  | {
      /** True when the link target and label have valid syntax. */
      ok: true;
      /** Parsed target, without resolving record references. */
      target: {
        /** Whether the target is a record reference or a URL. */
        kind: "reference" | "url";
        /** Authored reference or decoded URL. */
        value: string;
      };
      /** Plain-text link label, when supplied. */
      label?: string;
    }
  | {
      /** False when the link cannot be interpreted. */
      ok: false;
      /** Syntax or URL-policy failure that prevented parsing. */
      error: "incomplete" | "missing-target" | "invalid-url" | "invalid-label";
    };

/**
 * Find fenced code lines in framing-free prose, including an incomplete fence.
 *
 * @param text - Authored prose.
 * @returns Half-open UTF-16 ranges relative to the prose.
 */
export function fencedProseRanges(text: string): Array<{
  /** Inclusive UTF-16 offset of the fenced line in the supplied prose. */
  start: number;
  /** Exclusive UTF-16 offset of the fenced line in the supplied prose. */
  end: number;
}> {
  const ENDING = new RegExp(LINE_ENDING, "gu");
  const state: CodeBoundaryState = { containers: [], indented: false, paragraph: false };
  const ranges: Array<{ start: number; end: number }> = [];
  let start = 0;
  for (const ending of [...text.matchAll(ENDING), undefined]) {
    const end = ending?.index ?? text.length;
    const line = text.slice(start, end);
    const wasFenced = fenceContinues(line, state);
    scanCodeBoundaryLine(line, state);
    if ((wasFenced || state.fence) && end > start) ranges.push({ start, end });
    start = end + (ending?.[0].length ?? 0);
  }
  return ranges;
}

/** Find the opener of an unclosed fenced code block in framing-free prose. */
export function unclosedMarkdownFenceRange(
  text: string,
): { start: number; end: number } | undefined {
  const ENDING = new RegExp(LINE_ENDING, "gu");
  const state: CodeBoundaryState = { containers: [], indented: false, paragraph: false };
  let opener: { start: number; end: number } | undefined;
  let start = 0;
  for (const ending of [...text.matchAll(ENDING), undefined]) {
    const end = ending?.index ?? text.length;
    const previousFence = state.fence;
    scanCodeBoundaryLine(text.slice(start, end), state);
    if (previousFence !== state.fence) opener = state.fence ? { start, end } : undefined;
    start = end + (ending?.[0].length ?? 0);
  }
  return state.fence ? opener : undefined;
}

/** Updates nested argument delimiters and reports a top-level closing brace. */
function inlineDelimiter(char: string, stack: string[]): boolean {
  if (char === PAREN_OPEN_CHAR || char === BRACKET_OPEN_CHAR) stack.push(char);
  else if (char === PAREN_CLOSE_CHAR && stack.at(-1) === PAREN_OPEN_CHAR) stack.pop();
  else if (char === BRACKET_CLOSE_CHAR && stack.at(-1) === BRACKET_OPEN_CHAR) stack.pop();
  else if (char === BRACE_CLOSE_CHAR && stack.length === 0) return true;
  return false;
}

/** Tracks delimiter, CSS lexical, and link-label state while scanning an inline tag. */
interface InlineTagScanState {
  stack: string[];
  lexical: CssLexicalState;
  isLink: boolean;
  label: boolean;
  separator?: number;
}

/** Consumes one lexical unit or delimiter while scanning an inline tag. */
function advanceInlineTag(
  text: string,
  index: number,
  state: InlineTagScanState,
): number | undefined {
  const consumed = consumeCssLexical(text, index, state.lexical, !state.label);
  if (consumed) return consumed - 1;
  const char = text[index];
  if (state.label) return char === BRACE_CLOSE_CHAR ? undefined : 0;
  const started = startCssQuoteOrComment(text, index, state.lexical);
  if (started) return started - 1;
  if (state.isLink && char === PIPE_CHAR && state.stack.length === 0) {
    state.label = true;
    state.separator = index;
    return 0;
  }
  return inlineDelimiter(char, state.stack) ? undefined : 0;
}

/** Scans from the tag name to its closing brace or the end of incomplete input. */
function inlineTagEnd(
  text: string,
  nameEnd: number,
  isLink: boolean,
): {
  end: number;
  separator?: number;
} {
  const state: InlineTagScanState = {
    stack: [],
    lexical: { comment: false, escaped: false },
    isLink,
    label: false,
  };
  let end = nameEnd;
  for (; end < text.length; end++) {
    const advance = advanceInlineTag(text, end, state);
    if (advance === undefined) break;
    end += advance;
  }
  return { end, ...(state.separator === undefined ? {} : { separator: state.separator }) };
}

/** Checks whether an opening brace is escaped by an odd run of backslashes. */
function isEscapedOpener(text: string, start: number): boolean {
  let slashes = 0;
  for (let i = start - 1; i >= 0 && text[i] === BACKSLASH_CHAR; i--) slashes++;
  return slashes % 2 !== 0;
}

/** Resolves a tag definition accepted in the selected inline scope. */
function supportedInlineDefinition(
  name: string,
  configuration: CssDocConfiguration,
  headerMetadata: boolean,
): CssDocTagDefinition | undefined {
  const definition = configuration.tryGetTagDefinition(name);
  if (!definition || !configuration.isTagSupported(definition)) return undefined;
  const isHeaderOnly =
    HEADER_ONLY_METADATA_TAGS.has(definition.canonicalName) ||
    HEADER_METADATA_BLOCK_TAGS.has(definition.canonicalName);
  const isInline = definition.syntaxKind === "inline" && (headerMetadata || !isHeaderOnly);
  const isHeaderMetadata = headerMetadata && isHeaderOnly;
  return isInline || isHeaderMetadata ? definition : undefined;
}

/** Follows aliases to the definition that owns the custom metadata grammar. */
function metadataDefinition(
  definition: CssDocTagDefinition,
  configuration: CssDocConfiguration,
): CssDocTagDefinition {
  const visited = new Set<string>();
  let current = definition;
  while (current.aliasFor && !visited.has(current.tagNameWithoutAt)) {
    visited.add(current.tagNameWithoutAt);
    const target = configuration.tryGetTagDefinition(current.aliasFor);
    if (!target) break;
    current = target;
  }
  return current;
}

/** Recognizes a supported inline tag at one source offset. */
function inlineTagAt(
  text: string,
  start: number,
  configuration: CssDocConfiguration,
  headerMetadata = false,
): { tag: InlineTag; end: number } | undefined {
  if (text[start] !== BRACE_OPEN_CHAR || text[start + 1] !== AT_CHAR) return undefined;
  if (isEscapedOpener(text, start)) return undefined;
  const name = NAME.exec(text.slice(start + 2))?.groups.name;
  if (!name) return undefined;
  const definition = supportedInlineDefinition(name, configuration, headerMetadata);
  if (!definition) return undefined;
  const metadata = headerMetadata
    ? metadataDefinition(definition, configuration).metadata
    : undefined;
  const nameEnd = start + 2 + name.length;
  const { end, separator } = inlineTagEnd(text, nameEnd, definition.canonicalName === "link");
  const closed = end < text.length;
  return {
    tag: {
      start,
      end: closed ? end + 1 : end,
      nameEnd,
      tag: definition.canonicalName,
      closed,
      ...(separator === undefined ? {} : { separator }),
      ...(metadata === undefined ? {} : { metadata }),
    },
    end,
  };
}

/**
 * Scan recognized inline tags without interpreting their arguments.
 *
 * @param text - Text to scan.
 * @param configuration - Active tag vocabulary.
 * @returns Non-overlapping ranges in source order, including incomplete tags.
 */
export function scanInlineTags(
  text: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): InlineTag[] {
  return scanInlineTagsInScope(text, configuration, false);
}

/**
 * Scan recognized inline metadata in a block-tag header, including metadata aliases of block tags.
 *
 * @param text - Header text, excluding any prose divider and body.
 * @param configuration - Active tag vocabulary.
 * @returns Metadata ranges in source order.
 */
export function scanInlineMetadata(
  text: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): InlineTag[] {
  return scanInlineTagsInScope(text, configuration, true);
}

/** Tracks brackets and functions in a selector header. */
function updateSelectorHeaderStack(stack: string[], char: string): void {
  if (char === BRACKET_OPEN_CHAR || char === PAREN_OPEN_CHAR) stack.push(char);
  else if (
    (char === BRACKET_CLOSE_CHAR && stack.at(-1) === BRACKET_OPEN_CHAR) ||
    (char === PAREN_CLOSE_CHAR && stack.at(-1) === PAREN_OPEN_CHAR)
  ) {
    stack.pop();
  }
}

/**
 * Scan inline-tag-shaped tokens outside CSS strings, brackets, and functions.
 *
 * @param text - Selector header text without its prose.
 * @param configuration - Active tag vocabulary.
 * @returns Top-level candidate ranges in source order.
 */
export function scanSelectorHeaderCandidates(
  text: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): InlineTagCandidate[] {
  const result: InlineTagCandidate[] = [];
  const state: CssLexicalState = { comment: false, escaped: false };
  const stack: string[] = [];
  for (let index = 0; index < text.length; index++) {
    const consumed =
      consumeCssLexical(text, index, state) || startCssQuoteOrComment(text, index, state);
    if (consumed) {
      index += consumed - 1;
      continue;
    }
    if (stack.length === 0) {
      const candidate = selectorHeaderCandidate(text, index, configuration);
      if (candidate) {
        result.push(candidate);
        index = candidate.end - 1;
        continue;
      }
    }
    updateSelectorHeaderStack(stack, text[index]);
  }
  return result;
}

/** Reads one top-level selector header candidate. */
function selectorHeaderCandidate(
  text: string,
  start: number,
  configuration: CssDocConfiguration,
): InlineTagCandidate | undefined {
  if (text[start] !== BRACE_OPEN_CHAR || text[start + 1] !== AT_CHAR) return undefined;
  const name = NAME.exec(text.slice(start + 2))?.groups.name;
  if (!name) return undefined;
  const nameEnd = start + 2 + name.length;
  const definition = configuration.tryGetTagDefinition(name);
  const { end } = inlineTagEnd(text, nameEnd, definition?.canonicalName === "link");
  const closed = end < text.length;
  return { start, end: closed ? end + 1 : end, nameEnd, name, closed };
}

/**
 * Scan recognized metadata outside CSS strings, brackets, and functions.
 *
 * @param text - Selector header text without its prose.
 * @param configuration - Active tag vocabulary.
 * @returns Top-level metadata ranges in source order.
 */
export function scanSelectorHeaderMetadata(
  text: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): InlineTag[] {
  return scanSelectorHeaderCandidates(text, configuration).flatMap(({ start }) => {
    const scanned = inlineTagAt(text, start, configuration, true);
    return scanned ? [scanned.tag] : [];
  });
}

/** Scans tags in the selected prose or header-metadata scope. */
function scanInlineTagsInScope(
  text: string,
  configuration: CssDocConfiguration,
  headerMetadata: boolean,
): InlineTag[] {
  const result: InlineTag[] = [];
  for (let start = 0; start + 1 < text.length; start++) {
    const scanned = inlineTagAt(text, start, configuration, headerMetadata);
    if (!scanned) continue;
    result.push(scanned.tag);
    start = scanned.end;
  }
  return result;
}

/**
 * Scan inline tags between protected ranges such as Markdown code spans.
 *
 * @param text - Text to scan.
 * @param protectedRanges - Ordered, non-overlapping UTF-16 ranges to exclude.
 * @param configuration - Active tag vocabulary.
 * @returns Source-relative inline tags in source order.
 * @throws If a protected range is invalid or out of order.
 */
export function scanInlineTagsOutsideCode(
  text: string,
  protectedRanges: ReadonlyArray<{ start: number; end: number }>,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): InlineTag[] {
  const result: InlineTag[] = [];
  const append = (start: number, end: number): void => {
    for (const tag of scanInlineTags(text.slice(start, end), configuration)) {
      result.push({
        ...tag,
        start: tag.start + start,
        end: tag.end + start,
        nameEnd: tag.nameEnd + start,
        ...(tag.separator === undefined ? {} : { separator: tag.separator + start }),
      });
    }
  };
  visitUnprotectedRanges(text.length, protectedRanges, append);
  return result;
}

/**
 * Scan inline-tag-shaped tokens between protected ranges such as Markdown code spans.
 *
 * @param text - Text to scan.
 * @param protectedRanges - Ordered, non-overlapping UTF-16 ranges to exclude.
 * @param configuration - Active vocabulary, used to parse known link aliases.
 * @returns Source-relative candidates in source order.
 * @throws If a protected range is invalid or out of order.
 */
export function scanInlineTagCandidatesOutsideCode(
  text: string,
  protectedRanges: ReadonlyArray<{ start: number; end: number }>,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): InlineTagCandidate[] {
  const result: InlineTagCandidate[] = [];
  const append = (start: number, end: number): void => {
    const segment = text.slice(start, end);
    for (let offset = 0; offset + 1 < segment.length; offset++) {
      if (segment[offset] !== BRACE_OPEN_CHAR || segment[offset + 1] !== AT_CHAR) continue;
      if (isEscapedOpener(segment, offset)) continue;
      const name = NAME.exec(segment.slice(offset + 2))?.groups.name;
      if (!name) continue;
      const nameEnd = offset + 2 + name.length;
      const definition = configuration.tryGetTagDefinition(name);
      const { end: tagEnd } = inlineTagEnd(segment, nameEnd, definition?.canonicalName === "link");
      const closed = tagEnd < segment.length;
      result.push({
        start: start + offset,
        end: start + (closed ? tagEnd + 1 : tagEnd),
        nameEnd: start + nameEnd,
        name,
        closed,
      });
      offset = tagEnd;
    }
  };
  visitUnprotectedRanges(text.length, protectedRanges, append);
  return result;
}

/** Validates protected ranges and visits the source segments between them. */
function visitUnprotectedRanges(
  textLength: number,
  protectedRanges: ReadonlyArray<{ start: number; end: number }>,
  append: (start: number, end: number) => void,
): void {
  let cursor = 0;
  for (const range of protectedRanges) {
    if (
      !Number.isInteger(range.start) ||
      !Number.isInteger(range.end) ||
      range.start < cursor ||
      range.end < range.start ||
      range.end > textLength
    ) {
      throw new RangeError("Invalid protected code range");
    }
    append(cursor, range.start);
    cursor = range.end;
  }
  append(cursor, textLength);
}

/**
 * Interpret a scanned link's target and plain-text label without resolving references.
 *
 * @param text - The source text supplied to {@link scanInlineTags}.
 * @param tag - A link returned by the scanner for that text.
 * @returns A decoded URL or authored reference and optional label, or a syntax error.
 * @throws If the tag isn't a link or its offsets don't describe the supplied text.
 */
export function parseInlineLink(text: string, tag: InlineTag): InlineLinkResult {
  assertInlineLinkRange(text, tag);
  if (!tag.closed) return { ok: false, error: "incomplete" };
  const end = tag.end - 1;
  const rawTarget = text.slice(tag.nameEnd, tag.separator ?? end).trim();
  if (!rawTarget) return { ok: false, error: "missing-target" };
  const label =
    tag.separator === undefined
      ? undefined
      : parseLinkLabel(text.slice(tag.separator + 1, end).trim());
  if (label === null) return { ok: false, error: "invalid-label" };
  const target = parseLinkTarget(rawTarget);
  if (!target) return { ok: false, error: "invalid-url" };
  return { ok: true, target, ...(label === undefined ? {} : { label }) };
}

/** Validates the offsets and tag kind before interpreting an inline link. */
function assertInlineLinkRange(text: string, tag: InlineTag): void {
  if (
    tag.tag !== "link" ||
    tag.start < 0 ||
    tag.nameEnd < tag.start + 2 ||
    tag.end < tag.nameEnd ||
    tag.end > text.length ||
    (tag.separator !== undefined && (tag.separator < tag.nameEnd || tag.separator >= tag.end))
  ) {
    throw new RangeError("Invalid inline link range");
  }
}

/** Decodes supported escapes in a link label, rejecting malformed escapes. */
function parseLinkLabel(raw: string): string | null {
  let label = "";
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] !== BACKSLASH_CHAR) {
      label += raw[i];
      continue;
    }
    const next = raw[++i];
    if (next !== BACKSLASH_CHAR && next !== PIPE_CHAR && next !== BRACE_CLOSE_CHAR) return null;
    label += next;
  }
  return label.trim() ? label : null;
}

/** Decodes a `url(...)` target represented by a JSON string. */
function decodeUrlTarget(rawTarget: string): string | undefined {
  try {
    const decoded: unknown = JSON.parse(rawTarget.slice(4, -1).trim());
    return typeof decoded === "string" ? decoded : undefined;
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/** Checks whether a decoded URL uses an allowed scheme and has a safe shape. */
function isAllowedUrlTarget(value: string): boolean {
  if (!safeProseUrl(value)) return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:" || url.protocol === "mailto:") &&
      (url.protocol !== "mailto:" || Boolean(url.pathname))
    );
  } catch (error) {
    if (error instanceof TypeError) return false;
    throw error;
  }
}

/** Distinguishes authored record references from validated URL targets. */
function parseLinkTarget(
  rawTarget: string,
): { kind: "reference" | "url"; value: string } | undefined {
  if (!rawTarget.startsWith(`url${PAREN_OPEN_CHAR}`)) {
    return { kind: "reference", value: rawTarget };
  }
  if (!rawTarget.endsWith(PAREN_CLOSE_CHAR)) return undefined;
  const decoded = decodeUrlTarget(rawTarget);
  if (decoded === undefined || !isAllowedUrlTarget(decoded)) return undefined;
  return { kind: "url", value: decoded };
}
