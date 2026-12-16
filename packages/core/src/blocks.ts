import {
  type NamedRegExp,
  AT_CHAR,
  BRACE_OPEN_CHAR,
  CARRIAGE_RETURN_CHAR,
  LINE_FEED_CHAR,
} from "@cssdoc/regex";

import { scanCodeBoundaryLine, scanCodeFences, type CodeBoundaryState } from "./code-boundaries.ts";
import { CssDocConfiguration } from "./configuration.ts";
import { frameCommentLines, type FramedCommentLine } from "./framing.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import {
  analyzeDocCommentHeader,
  docProseStart,
  hasStructureDocDivider,
  opensStructureAtRule,
  scanStructureLine,
  type DocCommentHeaderAnalysis,
  type StructureBoundaryState,
} from "./structure-boundaries.ts";

/** Recognizes a structure tag block before Markdown fence scanning. */
const STRUCTURE: RegExp = /^@structure(?:\s|$)/u;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches the tag name at the start of a framed doc-comment line. */
const TAG_LINE = /^\s*@(?<name>[A-Za-z][\w-]*)/u as NamedRegExp<
  LocalCaptureNames["blocks.TAG_LINE"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Recognizes indented at-rules that belong to a structure block. */
const INDENTED_AT_RULE: RegExp = /^\s+@/u;
/** Tags whose headers contain CSS selectors or query preludes. */
const CSS_SUBJECT_TAGS: ReadonlySet<string> = new Set([
  "selector",
  "modifier",
  "part",
  "wrapper",
  "cssstate",
  "scope",
  "media",
  "supports",
  "container",
  "structure",
]);

/** A tag block and its source range within a doc-comment input. */
export interface DocCommentBlock {
  /** Framing-free block text. */
  text: string;
  /** Inclusive UTF-16 offset of the tag opener. */
  start: number;
  /** Exclusive UTF-16 offset of the last non-whitespace character in the block. */
  end: number;
  /** Framing-free text segments and their corresponding source offsets. */
  segments: DocCommentSegment[];
  /** One parsed tag header for the block's first line, when a divider is present. */
  header?: DocCommentHeaderAnalysis;
}

/** A contiguous UTF-16 range shared by block text and the original comment. */
export interface DocCommentSegment {
  /** Inclusive offset into the block text. */
  textStart: number;
  /** Inclusive offset into the original comment. */
  sourceStart: number;
  /** Length in UTF-16 code units. */
  length: number;
}

/**
 * Find the first nonempty authored line before the first block tag.
 *
 * @param raw - The original doc comment.
 * @param blocks - Blocks collected from the comment.
 * @returns A source-relative range, or `undefined` if no leading prose exists.
 */
export function docCommentPreludeRange(
  raw: string,
  blocks: readonly DocCommentBlock[],
): { start: number; end: number } | undefined {
  const firstTag = blocks[0]?.start;
  if (firstTag === undefined) return undefined;
  for (const line of frameCommentLines(raw, "framed")) {
    if (line.start >= firstTag) break;
    const text = line.text.slice(0, firstTag - line.start);
    const start = text.length - text.trimStart().length;
    const end = text.trimEnd().length;
    if (start < end) return { start: line.start + start, end: line.start + end };
  }
  return undefined;
}

/**
 * Find fenced code lines in collected doc blocks, independently of prose mode.
 *
 * @param blocks - Blocks produced by {@link collectDocCommentBlocks}.
 * @returns Half-open UTF-16 ranges relative to the original comment.
 */
export function docCommentFenceRanges(blocks: readonly DocCommentBlock[]): Array<{
  /** Inclusive UTF-16 offset of the fenced line in the original comment. */
  start: number;
  /** Exclusive UTF-16 offset of the fenced line in the original comment. */
  end: number;
}> {
  const ranges: Array<{ start: number; end: number }> = [];
  for (const block of blocks) {
    if (STRUCTURE.exec(block.text) !== null) continue;
    const scan = scanCodeFences(block.text, (line, first) => {
      if (!first) return { text: line, offset: 0 };
      const offset = docProseStart(line);
      return offset === undefined ? undefined : { text: line.slice(offset), offset };
    });
    ranges.push(...scan.ranges.map(({ start, end }) => blockSourceRange(block, start, end)));
  }
  return ranges;
}

/**
 * Map a range of framing-free block text back to the original comment.
 *
 * @param block - The block containing the range.
 * @param start - Inclusive UTF-16 offset in the block text.
 * @param end - Exclusive UTF-16 offset in the block text.
 * @returns The corresponding half-open range in the comment.
 * @throws If the offsets are not a valid range in the block.
 */
export function blockSourceRange(
  block: DocCommentBlock,
  start: number,
  end: number,
): {
  /** Inclusive UTF-16 offset in the original comment. */
  start: number;
  /** Exclusive UTF-16 offset in the original comment. */
  end: number;
} {
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    end > block.text.length
  ) {
    throw new RangeError("Invalid doc-comment block range");
  }
  const sourceStart = blockSourcePoint(block, start, false);
  return {
    start: sourceStart,
    end: start === end ? sourceStart : blockSourcePoint(block, end, true),
  };
}

/** Finds the segment containing an offset, preferring the preceding segment at end boundaries. */
function blockSourcePoint(block: DocCommentBlock, offset: number, preferPrevious: boolean): number {
  let low = 0;
  let high = block.segments.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const start = block.segments[middle].textStart;
    if (start < offset || (!preferPrevious && start === offset)) low = middle + 1;
    else high = middle;
  }
  const segment = block.segments[Math.max(0, low - 1)];
  if (offset >= segment.textStart && offset <= segment.textStart + segment.length) {
    return segment.sourceStart + offset - segment.textStart;
  }
  const last = block.segments.at(-1)!;
  return last.sourceStart + last.length;
}

/** Tracks collected blocks and active structure/code scanning state. */
interface BlockScanState {
  blocks: DocCommentBlock[];
  inStructure: boolean;
  structureHasBody: boolean;
  structure: StructureBoundaryState;
  code: CodeBoundaryState;
}

/** Determines whether a tag-looking line begins a new block. */
function isBlockStart(
  line: string,
  lines: readonly FramedCommentLine[],
  lineIndex: number,
  tagName: string,
  inCode: boolean,
  state: BlockScanState,
  known: boolean,
): boolean {
  if (inCode) return false;
  if (!state.inStructure) return true;
  const nested =
    state.structure.stack.length > 0 &&
    (state.structureHasBody || state.structure.stack.includes(BRACE_OPEN_CHAR));
  if (nested) return false;
  if (hasStructureDocDivider(line)) return true;
  if (opensStructureAtRule(line, lines, lineIndex)) return false;
  if (!known) return false;
  return tagName === "structure" || !INDENTED_AT_RULE.test(line);
}

/** Creates a block for a tag line and initializes its structure or prose state. */
function startBlock(
  line: string,
  sourceStart: number,
  tagName: string,
  tagLength: number,
  state: BlockScanState,
  configuration: CssDocConfiguration,
): void {
  const tagStart = line.indexOf(AT_CHAR);
  const blockText = line.slice(tagStart);
  const header = analyzeDocCommentHeader(
    blockText,
    tagName.length + 1,
    CSS_SUBJECT_TAGS.has(tagName) ||
      configuration.tryGetTagDefinition(
        configuration.tryGetTagDefinition(tagName)?.canonicalName ?? tagName,
      )?.customBlock !== undefined,
  );
  state.blocks.push({
    text: blockText,
    start: sourceStart + tagStart,
    end: sourceStart + line.trimEnd().length,
    segments: [{ textStart: 0, sourceStart: sourceStart + tagStart, length: blockText.length }],
    header,
  });
  state.inStructure = tagName === "structure";
  state.structureHasBody = false;
  state.code = { containers: [], indented: false, paragraph: false };
  if (state.inStructure) {
    state.structure = { stack: [], comment: false, escaped: false };
    scanStructureLine(line.slice(tagLength), state.structure);
    return;
  }
  const proseStart = header?.proseStart;
  if (proseStart !== undefined) {
    scanCodeBoundaryLine(blockText.slice(proseStart), state.code);
  }
}

/** Adds a continuation line and its source mapping to the current block. */
function appendBlockLine(
  line: string,
  sourceStart: number,
  previous: FramedCommentLine,
  state: BlockScanState,
): void {
  const block = state.blocks.at(-1)!;
  const { ending } = previous;
  block.segments.push({
    textStart: block.text.length,
    sourceStart: previous.end,
    length: ending.length,
  });
  if (line.length > 0) {
    block.segments.push({
      textStart: block.text.length + ending.length,
      sourceStart,
      length: line.length,
    });
  }
  block.text += ending + line;
  const lastNonWhitespace = line.trimEnd().length;
  if (lastNonWhitespace > 0) block.end = sourceStart + lastNonWhitespace;
  if (!state.inStructure) return;
  if (!state.structureHasBody && !state.structure.stack.includes(BRACE_OPEN_CHAR)) {
    state.structure = { stack: [], comment: false, escaped: false };
  }
  state.structureHasBody = true;
  scanStructureLine(line, state.structure);
}

/** Computes the end offset of block text, excluding closing-comment framing. */
function blockTextEnd(
  raw: string,
  framed: boolean,
  text: string,
  lines: readonly FramedCommentLine[],
): number {
  let end = text.length;
  const last = lines.at(-1)!;
  if (framed && raw.endsWith("*/") && lines.length > 1 && last.text.trim() === "") {
    const previous = lines.at(-2)!;
    end -= last.text.length + previous.ending.length;
    if (previous.ending === LINE_FEED_CHAR && previous.text.endsWith(CARRIAGE_RETURN_CHAR)) end--;
  }
  return end;
}

/** Stores a line index and offsets used to begin a block scan. */
interface BlockScanPosition {
  lineIndex: number;
  lineStart: number;
  leadingTrim: number;
}

/** Finds the line and leading offset containing a source position. */
function blockScanPosition(lines: readonly FramedCommentLine[], start: number): BlockScanPosition {
  let lineIndex = 0;
  let lineStart = 0;
  while (lineIndex < lines.length - 1 && lineStart + lines[lineIndex].text.length < start) {
    lineStart += lines[lineIndex].text.length + lines[lineIndex].ending.length;
    lineIndex++;
  }
  return { lineIndex, lineStart, leadingTrim: start - lineStart };
}

/** Scans one framed line for a new tag block or continuation text. */
function scanBlockLine(
  lines: readonly FramedCommentLine[],
  lineIndex: number,
  lineStart: number,
  leadingTrim: number,
  end: number,
  configuration: CssDocConfiguration,
  state: BlockScanState,
): void {
  const framedLine = lines[lineIndex];
  const line = framedLine.text.slice(
    leadingTrim,
    Math.min(framedLine.text.length, end - lineStart),
  );
  const sourceStart = framedLine.start + leadingTrim;
  const inCode =
    state.blocks.length > 0 && !state.inStructure && scanCodeBoundaryLine(line, state.code);
  const tagMatch = TAG_LINE.exec(line);
  if (tagMatch !== null) {
    const tagName = tagMatch.groups.name;
    if (tagName !== undefined) {
      const known = configuration.tryGetTagDefinition(tagName) !== undefined;
      if (isBlockStart(line, lines, lineIndex, tagName, inCode, state, known)) {
        startBlock(line, sourceStart, tagName, tagMatch[0].length, state, configuration);
        return;
      }
    }
  }
  if (state.blocks.length > 0) appendBlockLine(line, sourceStart, lines[lineIndex - 1], state);
}

/** Scans framed lines from a starting position through the requested text end. */
function scanBlockLines(
  lines: readonly FramedCommentLine[],
  end: number,
  configuration: CssDocConfiguration,
  state: BlockScanState,
  position: BlockScanPosition,
): { lineIndex: number; lineStart: number } {
  let { lineIndex, lineStart, leadingTrim } = position;
  for (; lineIndex < lines.length && lineStart < end; lineIndex++) {
    const framedLine = lines[lineIndex];
    scanBlockLine(lines, lineIndex, lineStart, leadingTrim, end, configuration, state);
    lineStart += framedLine.text.length + framedLine.ending.length;
    leadingTrim = 0;
  }
  return { lineIndex, lineStart };
}

/** Preserves the final line ending when it lies within the scanned block text. */
function appendTrailingBlockEnding(
  lines: readonly FramedCommentLine[],
  end: number,
  cursor: { lineIndex: number; lineStart: number },
  state: BlockScanState,
): void {
  const { lineIndex, lineStart } = cursor;
  if (state.blocks.length === 0 || lineStart !== end || lineIndex === 0) return;
  const previous = lines[lineIndex - 1];
  if (!previous.ending) return;
  const block = state.blocks.at(-1)!;
  block.segments.push({
    textStart: block.text.length,
    sourceStart: previous.end,
    length: previous.ending.length,
  });
  block.text += previous.ending;
}

/**
 * Collect tag blocks while retaining their offsets in the comment input.
 *
 * @param raw - A block comment or its inner text.
 * @param configuration - The active tag configuration (defaults to the standard vocabulary).
 * @returns The tag blocks in source order.
 */
export function collectDocCommentBlocks(
  raw: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): DocCommentBlock[] {
  const framed = raw.startsWith("/*");
  const lines = frameCommentLines(raw, framed ? "framed" : "none");
  const text = lines.map((line) => line.text + line.ending).join("");
  const start = text.length - text.trimStart().length;
  const end = blockTextEnd(raw, framed, text, lines);
  const position = blockScanPosition(lines, start);
  const state: BlockScanState = {
    blocks: [],
    inStructure: false,
    structureHasBody: false,
    structure: { stack: [], comment: false, escaped: false },
    code: { containers: [], indented: false, paragraph: false },
  };
  const cursor = scanBlockLines(lines, end, configuration, state, position);
  appendTrailingBlockEnding(lines, end, cursor, state);
  return state.blocks;
}
