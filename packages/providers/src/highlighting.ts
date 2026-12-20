/** @module \@cssdoc/providers/highlighting */
import {
  CssDocConfiguration,
  blockSourceRange,
  fencedProseRanges,
  scanInlineMetadata,
  scanInlineTagsOutsideCode,
  type DocCommentBlock,
  type CssDocTagDefinition,
  type InlineTag,
} from "@cssdoc/core/lite";
import {
  markdownCodeRanges,
  markdownSyntaxRanges,
  parseDocCommentProse,
  type MarkdownSyntaxRange,
} from "@cssdoc/core/prose";
import {
  CSSDOC_LEADING_TAG,
  CSS_IDENTIFIER_CONT,
  TOKEN_CUSTOM_PROPERTY,
  LINE_ENDING as REGEX_LINE_ENDING,
  CARRIAGE_RETURN_CHAR,
  LINE_FEED_CHAR,
} from "@cssdoc/regex";

import { tokenize, tokenTypes } from "./css-tokenizer.ts";

/** Reuses the shared pattern for leading documentation tags. */
const TAG: typeof CSSDOC_LEADING_TAG = CSSDOC_LEADING_TAG;
/** Matches source line endings in comment blocks. */
const LINE_ENDING: RegExp = REGEX_LINE_ENDING;
/** Finds custom properties in prose without changing the shared pattern's cursor. */
const CUSTOM_PROPERTIES = new RegExp(TOKEN_CUSTOM_PROPERTY, "gu");
/** Built-in tags whose first line contains a valid subject without a prose divider. */
const UNDIVIDED_SUBJECT_TAGS = new Set([
  "affects",
  "container",
  "csspart",
  "cssstate",
  "deprecated",
  "element",
  "example",
  "extends",
  "function",
  "group",
  "keyframes",
  "layer",
  "media",
  "member",
  "memberOf",
  "modifier",
  "part",
  "property",
  "pseudo",
  "ref",
  "related",
  "scope",
  "selector",
  "since",
  "slot",
  "stage",
  "supports",
  "token",
  "wrapper",
]);

export { highlightDirectives } from "./directives.ts";
export type { DirectiveHighlight } from "./directives.ts";

/** A source-mapped doc-comment highlighting span. */
export interface DocHighlight {
  /** Inclusive UTF-16 offset in the supplied comment. */
  start: number;
  /** Exclusive UTF-16 offset in the supplied comment. */
  end: number;
  /** Semantic role of this span. */
  role:
    | "blockTag"
    | "argument"
    | "property"
    | "divider"
    | "inlineTag"
    | "inlinePunctuation"
    | "inlineContent"
    | "markdown"
    | "structureSelector"
    | "structureAtRule"
    | "structurePunctuation"
    | "code";
  /** Canonical name of the containing tag, without `@`. */
  tag: string;
  /** Markdown construct for a Markdown span. */
  markdownKind?: MarkdownSyntaxRange["kind"];
}

/** Adds source-mapped highlights for selectors and punctuation in a structure block. */
function addStructureHighlights(
  result: DocHighlight[],
  block: DocCommentBlock,
  start: number,
): void {
  const text = block.text.slice(start);
  const state: StructureHighlightState = {
    text,
    dot: undefined,
    bracketStart: undefined,
    brackets: 0,
    consume: (from, to, role) => {
      for (const range of mappedRanges(block, start + from, start + to)) {
        result.push({ ...range, role, tag: "structure" });
      }
    },
  };
  tokenize(text, (type, from, to) => consumeStructureToken(state, type, from, to));
  if (state.bracketStart !== undefined) {
    state.consume(state.bracketStart, text.length, "structureSelector");
  }
}

/** Tracks selector token state while highlighting structure prose. */
interface StructureHighlightState {
  text: string;
  dot: number | undefined;
  bracketStart: number | undefined;
  brackets: number;
  consume: (from: number, to: number, role: DocHighlight["role"]) => void;
}

/** Classifies a structure token and updates bracket and class state. */
function consumeStructureToken(
  state: StructureHighlightState,
  type: number,
  from: number,
  to: number,
): void {
  const { text } = state;
  if (state.brackets > 0) {
    consumeBracketToken(state, type, to);
    return;
  }
  if (consumeClassToken(state, type, from, to)) return;
  if (type === tokenTypes.Delim && text[from] === ".") state.dot = from;
  else if (type === tokenTypes.LeftSquareBracket) {
    state.bracketStart = from;
    state.brackets = 1;
  } else if (type === tokenTypes.Hash) state.consume(from, to, "structureSelector");
  else if (type === tokenTypes.AtKeyword) state.consume(from, to, "structureAtRule");
  else if (isStructureBrace(type)) state.consume(from, to, "structurePunctuation");
}

/** Consumes a nested attribute-selector token range. */
function consumeBracketToken(state: StructureHighlightState, type: number, to: number): void {
  if (type === tokenTypes.LeftSquareBracket) state.brackets++;
  if (type !== tokenTypes.RightSquareBracket) return;
  state.brackets--;
  if (state.brackets !== 0 || state.bracketStart === undefined) return;
  state.consume(state.bracketStart, to, "structureSelector");
  state.bracketStart = undefined;
}

/** Highlights an identifier immediately following a class-selector dot. */
function consumeClassToken(
  state: StructureHighlightState,
  type: number,
  from: number,
  to: number,
): boolean {
  const { dot } = state;
  if (dot === undefined) return false;
  state.dot = undefined;
  if (type !== tokenTypes.Ident || from !== dot + 1) return false;
  state.consume(dot, to, "structureSelector");
  return true;
}

/** Checks whether a token is a structure block brace. */
function isStructureBrace(type: number): boolean {
  return type === tokenTypes.LeftCurlyBracket || type === tokenTypes.RightCurlyBracket;
}

/** Adds source-mapped spans for recognized Markdown syntax. */
function addMarkdownHighlights(
  result: DocHighlight[],
  text: string,
  code: ReadonlyArray<{ start: number; end: number }>,
  map: (start: number, end: number) => Array<{ start: number; end: number }>,
  configuration: CssDocConfiguration,
  tag: string,
): void {
  const markdown = markdownSyntaxRanges(text, configuration);
  const blocked = [...code, ...scanInlineTagsOutsideCode(text, code, configuration)];
  const boundaries = [
    ...new Set([
      ...markdown.flatMap((range) => [range.start, range.end]),
      ...blocked.flatMap((range) => [range.start, range.end]),
    ]),
  ].toSorted((a, b) => a - b);
  for (let i = 0; i + 1 < boundaries.length; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    if (isBlockedRange(blocked, start, end)) continue;
    const scope = markdownScopeAt(markdown, start, end);
    if (scope === undefined) continue;
    for (const source of map(start, end)) {
      result.push({ ...source, role: "markdown", tag, markdownKind: scope.kind });
    }
  }
}

/** Checks whether a range overlaps code or inline-tag content. */
function isBlockedRange(
  ranges: ReadonlyArray<{ start: number; end: number }>,
  from: number,
  to: number,
): boolean {
  return ranges.some((range) => from < range.end && to > range.start);
}

/** Finds the most deeply nested Markdown range covering a span. */
function markdownScopeAt(
  ranges: readonly MarkdownSyntaxRange[],
  from: number,
  to: number,
): MarkdownSyntaxRange | undefined {
  return ranges
    .filter((range) => from >= range.start && to <= range.end)
    .toSorted((a, b) => b.depth - a.depth)[0];
}

/** Maps a source offset into its corresponding prose-block offset. */
function textOffset(block: DocCommentBlock, sourceOffset: number): number {
  const segment = block.segments.find(
    (part) => sourceOffset >= part.sourceStart && sourceOffset < part.sourceStart + part.length,
  );
  if (!segment) throw new Error("Prose start is outside its source-mapped block");
  return segment.textStart + sourceOffset - segment.sourceStart;
}

/** Maps block-local offsets to source spans, excluding line-ending characters. */
function mappedRanges(
  block: DocCommentBlock,
  start: number,
  end: number,
): Array<{ start: number; end: number }> {
  return block.segments.flatMap((segment) => {
    const from = Math.max(start, segment.textStart);
    let to = Math.min(end, segment.textStart + segment.length);
    while (
      to > from &&
      (block.text[to - 1] === CARRIAGE_RETURN_CHAR || block.text[to - 1] === LINE_FEED_CHAR)
    ) {
      to--;
    }
    return from < to ? [blockSourceRange(block, from, to)] : [];
  });
}

/** Adds a highlight for each source range mapped from a block span. */
function appendMappedHighlight(
  result: DocHighlight[],
  map: (start: number, end: number) => Array<{ start: number; end: number }>,
  start: number,
  end: number,
  role: DocHighlight["role"],
  tag: string,
): void {
  for (const source of map(start, end)) result.push({ ...source, role, tag });
}

/** Adds punctuation, name, and content highlights for an inline tag. */
function addInlineTagHighlights(
  result: DocHighlight[],
  text: string,
  map: (start: number, end: number) => Array<{ start: number; end: number }>,
  inline: InlineTag,
): void {
  appendMappedHighlight(
    result,
    map,
    inline.start,
    inline.start + 1,
    "inlinePunctuation",
    inline.tag,
  );
  appendMappedHighlight(result, map, inline.start + 1, inline.nameEnd, "inlineTag", inline.tag);
  let contentStart = inline.nameEnd;
  const contentEnd = inline.closed ? inline.end - 1 : inline.end;
  while (contentStart < contentEnd && text[contentStart].trim() === "") contentStart++;
  if (contentStart < contentEnd) {
    appendMappedHighlight(result, map, contentStart, contentEnd, "inlineContent", inline.tag);
  }
  if (inline.closed) {
    appendMappedHighlight(result, map, inline.end - 1, inline.end, "inlinePunctuation", inline.tag);
  }
}

/** Adds protected-code and inline-tag highlights to a prose range. */
function addInlineHighlights(
  result: DocHighlight[],
  text: string,
  code: ReadonlyArray<{ start: number; end: number }>,
  map: (start: number, end: number) => Array<{ start: number; end: number }>,
  configuration: CssDocConfiguration,
  tag: string,
): void {
  for (const range of code) {
    appendMappedHighlight(result, map, range.start, range.end, "code", tag);
  }
  for (const inline of scanInlineTagsOutsideCode(text, code, configuration)) {
    addInlineTagHighlights(result, text, map, inline);
  }
}

/**
 * Highlight recognized tags and protected code using source-mapped prose boundaries.
 *
 * @param text - One complete or incomplete doc comment.
 * @param configuration - Active tag vocabulary.
 * @returns Non-overlapping spans in source order. Disabled and unknown tags aren't highlighted.
 */
export function highlightDocComment(
  text: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): DocHighlight[] {
  const doc = parseDocCommentProse(text, configuration);
  const result = doc.blocks.length === 0 ? highlightUnscopedProse(text, configuration) : [];
  for (const [index, block] of doc.blocks.entries()) {
    highlightBlock(result, text, doc, index, block, configuration);
  }
  for (const match of text.matchAll(CUSTOM_PROPERTIES)) {
    const start = match.index;
    const end = start + match[0].length;
    const previous = text[start - 1];
    if (previous && (previous === "\\" || CSS_IDENTIFIER_CONT.test(previous))) continue;
    if (result.some((span) => span.start < end && span.end > start)) continue;
    result.push({ start, end, role: "property", tag: "" });
  }
  return result.toSorted((a, b) => a.start - b.start);
}

/**
 * Highlight doc comments within a CSS source, retaining source-relative offsets.
 *
 * @param source - CSS text containing comments.
 * @param configuration - Active tag vocabulary.
 * @returns Highlights from doc comments in source order.
 */
export function highlightDocComments(
  source: string,
  configuration?: CssDocConfiguration,
): DocHighlight[] {
  const result: DocHighlight[] = [];
  tokenize(source, (type, start, end) => {
    if (type !== tokenTypes.Comment || !source.startsWith("/**", start)) return;
    for (const span of highlightDocComment(source.slice(start, end), configuration)) {
      result.push({ ...span, start: span.start + start, end: span.end + start });
    }
  });
  return result;
}

/** Highlights Markdown and inline tags in prose outside parsed tag blocks. */
function highlightUnscopedProse(text: string, configuration: CssDocConfiguration): DocHighlight[] {
  const result: DocHighlight[] = [];
  const mode = configuration.proseModeFor("remarks");
  const code = mode === "plain" ? fencedProseRanges(text) : markdownCodeRanges(text, configuration);
  addInlineHighlights(
    result,
    text,
    code,
    (start, end) => sourceLineRanges(text, start, end),
    configuration,
    "",
  );
  return result;
}

/** Splits a source span into non-empty line ranges. */
function sourceLineRanges(
  text: string,
  start: number,
  end: number,
): Array<{ start: number; end: number }> {
  const ranges: Array<{ start: number; end: number }> = [];
  let lineStart = start;
  for (let index = start; index < end; index++) {
    if (text[index] !== CARRIAGE_RETURN_CHAR && text[index] !== LINE_FEED_CHAR) continue;
    if (lineStart < index) ranges.push({ start: lineStart, end: index });
    lineStart = index + 1;
  }
  if (lineStart < end) ranges.push({ start: lineStart, end });
  return ranges;
}

/** Highlights the tag header, prose, and structure content of one block. */
function highlightBlock(
  result: DocHighlight[],
  text: string,
  doc: ReturnType<typeof parseDocCommentProse>,
  index: number,
  block: DocCommentBlock,
  configuration: CssDocConfiguration,
): void {
  const match = TAG.exec(block.text);
  if (!match) return;
  const definition = configuration.tryGetTagDefinition(match[1]);
  if (
    !definition ||
    !configuration.isTagSupported(definition) ||
    definition.syntaxKind === "inline"
  ) {
    return;
  }
  result.push({
    start: block.start,
    end: block.start + match[0].length,
    role: "blockTag",
    tag: definition.canonicalName,
  });
  const next = doc.blocks[index + 1]?.start ?? text.length;
  const body = doc.prose.find((item) => item.span.start >= block.start && item.span.start < next);
  const proseStart = body && body.text ? textOffset(block, body.span.start) : block.text.length;
  const structureStart = structureOffset(block, definition.canonicalName);
  addBlockHeader(result, block, match[0].length, body, configuration, definition);
  addBlockProse(
    result,
    block,
    match[0].length,
    proseStart,
    structureStart,
    body,
    configuration,
    definition.canonicalName,
  );
  if (definition.canonicalName === "structure") {
    addStructureHighlights(result, block, structureStart);
  }
}

/** Highlights a block header with or without a prose divider. */
function addBlockHeader(
  result: DocHighlight[],
  block: DocCommentBlock,
  tagEnd: number,
  body: ReturnType<typeof parseDocCommentProse>["prose"][number] | undefined,
  configuration: CssDocConfiguration,
  definition: CssDocTagDefinition,
): void {
  const tag = definition.canonicalName;
  if (body) {
    addHeaderHighlights(result, block, tagEnd, body, configuration, tag);
  } else if (
    definition.syntaxKind === "record" ||
    UNDIVIDED_SUBJECT_TAGS.has(tag) ||
    (definition.customBlock && definition.customBlock.placement !== "body")
  ) {
    const headerEnd = LINE_ENDING.exec(block.text)?.index ?? block.text.length;
    addHeaderSegments(result, block, tagEnd, headerEnd, configuration, tag);
  }
}

/** Finds the start of structure content after its tag header. */
function structureOffset(block: DocCommentBlock, tag: string): number {
  if (tag !== "structure") return block.text.length;
  const ending = LINE_ENDING.exec(block.text);
  return ending ? ending.index + ending[0].length : block.text.length;
}

/** Highlights block-tag arguments, inline tags, and the header divider. */
function addHeaderHighlights(
  result: DocHighlight[],
  block: DocCommentBlock,
  tagEnd: number,
  body: ReturnType<typeof parseDocCommentProse>["prose"][number],
  configuration: CssDocConfiguration,
  tag: string,
): void {
  const headerEnd = body.header.length;
  addHeaderSegments(result, block, tagEnd, headerEnd, configuration, tag);
  appendMapped(result, block, headerEnd, headerEnd + 1, "divider", tag);
}

/** Highlights header subjects outside inline metadata. */
function addHeaderSegments(
  result: DocHighlight[],
  block: DocCommentBlock,
  tagEnd: number,
  headerEnd: number,
  configuration: CssDocConfiguration,
  tag: string,
): void {
  const header = block.text.slice(tagEnd, headerEnd);
  const inline = scanInlineMetadata(header, configuration);
  const proseInline = scanInlineTagsOutsideCode(header, [], configuration);
  for (const metadata of inline) {
    if (proseInline.some((item) => item.start === metadata.start)) continue;
    addInlineTagHighlights(
      result,
      header,
      (from, to) => mappedRanges(block, tagEnd + from, tagEnd + to),
      metadata,
    );
  }
  let cursor = 0;
  for (const boundary of [...inline, { start: header.length, end: header.length }]) {
    const start = trimHeaderStart(header, cursor, boundary.start);
    const end = trimHeaderEnd(header, start, boundary.start);
    appendMapped(result, block, tagEnd + start, tagEnd + end, "argument", tag);
    cursor = boundary.end;
  }
}

/** Advances past whitespace at the start of a header segment. */
function trimHeaderStart(header: string, start: number, end: number): number {
  let offset = start;
  while (offset < end && header[offset].trim() === "") offset++;
  return offset;
}

/** Moves before trailing whitespace in a header segment. */
function trimHeaderEnd(header: string, start: number, end: number): number {
  let offset = end;
  while (offset > start && header[offset - 1].trim() === "") offset--;
  return offset;
}

/** Adds a highlight for every source range mapped from a block span. */
function appendMapped(
  result: DocHighlight[],
  block: DocCommentBlock,
  start: number,
  end: number,
  role: DocHighlight["role"],
  tag: string,
): void {
  for (const source of mappedRanges(block, start, end)) result.push({ ...source, role, tag });
}

/** Splits a block into header prose and parsed prose before highlighting. */
function addBlockProse(
  result: DocHighlight[],
  block: DocCommentBlock,
  tagEnd: number,
  proseStart: number,
  structureStart: number,
  body: ReturnType<typeof parseDocCommentProse>["prose"][number] | undefined,
  configuration: CssDocConfiguration,
  tag: string,
): void {
  const parts = body
    ? [
        { text: block.text.slice(tagEnd, proseStart), offset: tagEnd },
        { text: body.text, offset: proseStart, mode: body.mode },
      ]
    : [{ text: block.text.slice(tagEnd, structureStart), offset: tagEnd }];
  for (const part of parts) addProsePart(result, block, part, configuration, tag);
}

/** Highlights inline tags, code, and Markdown within one prose part. */
function addProsePart(
  result: DocHighlight[],
  block: DocCommentBlock,
  part: { text: string; offset: number; mode?: string },
  configuration: CssDocConfiguration,
  tag: string,
): void {
  const code =
    part.mode === "markdown"
      ? markdownCodeRanges(part.text, configuration)
      : fencedProseRanges(part.text);
  const map = (start: number, end: number) =>
    mappedRanges(block, part.offset + start, part.offset + end);
  addInlineHighlights(result, part.text, code, map, configuration, tag);
  if (part.mode === "markdown") {
    addMarkdownHighlights(result, part.text, code, map, configuration, tag);
  }
}
