import {
  blockSourceRange,
  type CssDocConfiguration,
  type CssDocCustomScalarDescriptor,
  type DocCommentBlock,
  type ParsedDoc,
} from "@cssdoc/core/lite";
import { tokenize, tokenTypes } from "css-tree/tokenizer";
import { string as cssString } from "css-tree/utils";

import { findTypedCustomBlock } from "./custom-block-completion.ts";

/** Typed block retained by the shared comment parser. */
type Occurrence = NonNullable<ParsedDoc["typedCustomBlocks"]>[number];

/** A value suggestion and the text inserted into the authored comment. */
export interface CustomBlockValueSuggestion {
  /** Value shown to the author. */
  label: string;
  /** Valid CSS string or boolean token inserted for this value. */
  text: string;
}

/** Suggestions and their comment-relative replacement range. */
export interface CustomBlockValueCompletion {
  /** Inclusive replacement offset. */
  start: number;
  /** Exclusive replacement offset. */
  end: number;
  /** Values accepted by the declaration. */
  values: CustomBlockValueSuggestion[];
}

/** Lists the finite values the editor can suggest. */
function valueSuggestions(descriptor: CssDocCustomScalarDescriptor): CustomBlockValueSuggestion[] {
  if (descriptor.kind === "boolean") {
    return ["true", "false"].map((value) => ({ label: value, text: value }));
  }
  if (descriptor.kind === "enum") {
    return descriptor.values.map((value) => {
      const text = cssString.encode(value);
      if (cssString.decode(text) !== value) {
        throw new TypeError("Custom block enum value cannot be represented as a CSS string.");
      }
      return { label: value, text };
    });
  }
  return [];
}

/** Locates a cursor in the declaration's value, not its metadata or prose. */
function valueRange(
  comment: string,
  offset: number,
  block: DocCommentBlock,
  occurrence: Occurrence,
): { start: number; end: number } | undefined {
  const newline = comment.indexOf("\n", block.start);
  const lineEnd = newline === -1 ? comment.length : newline;
  if (offset > lineEnd) return undefined;
  const argumentStart = block.start + occurrence.tagName.length + 1;
  const divider = block.header
    ? blockSourceRange(block, block.header.dividerStart, block.header.dividerStart).start
    : undefined;
  const placement = divider !== undefined && offset > divider ? "body" : "header";
  if (
    occurrence.declaration.placement !== "either" &&
    occurrence.declaration.placement !== placement
  ) {
    return undefined;
  }
  if (offset < argumentStart || (divider !== undefined && offset === divider)) return undefined;
  return locatedValueRange(comment, offset, block, occurrence, placement, argumentStart);
}

/** Selects an existing value or a whitespace-only empty value position. */
function locatedValueRange(
  comment: string,
  offset: number,
  block: DocCommentBlock,
  occurrence: Occurrence,
  placement: "header" | "body",
  argumentStart: number,
): { start: number; end: number } | undefined {
  const value = occurrence.valueRange;
  if (occurrence.raw) {
    if (occurrence.placement !== placement || offset < value.start || offset > value.end) {
      return undefined;
    }
    return value;
  }
  const start =
    placement === "body" && block.header
      ? blockSourceRange(block, block.header.proseStart, block.header.proseStart).start
      : argumentStart;
  if (offset < start || comment.slice(start, offset).trim()) return undefined;
  if (offset === argumentStart || comment[offset - 1]?.trim()) return undefined;
  return { start: offset, end: offset };
}

/** Find the current flat list item without splitting quoted commas. */
function listItemRange(
  comment: string,
  range: { start: number; end: number },
  offset: number,
): { start: number; end: number } | undefined {
  const text = comment.slice(range.start, range.end);
  if (!text.startsWith("[")) return undefined;
  const separators: number[] = [];
  let nested = false;
  tokenize(text, (kind, from, to) => {
    if (kind === tokenTypes.Comma) separators.push(from);
    if (kind === tokenTypes.LeftSquareBracket && from !== 0) nested = true;
    if (kind === tokenTypes.RightSquareBracket && to !== text.length) nested = true;
  });
  if (nested) return undefined;
  const relative = offset - range.start;
  const start = (separators.findLast((position) => position < relative) ?? 0) + 1;
  const end =
    separators.find((position) => position >= relative) ??
    (text.endsWith("]") ? text.length - 1 : text.length);
  if (relative < start || relative > end) return undefined;
  const item = text.slice(start, end);
  if (!item.trim()) return { start: offset, end: offset };
  return {
    start: range.start + start + item.length - item.trimStart().length,
    end: range.start + start + item.trimEnd().length,
  };
}

/**
 * Complete enum and boolean values at an authored typed custom block value.
 *
 * @param comment - Complete or unfinished doc comment.
 * @param offset - Cursor offset relative to the comment.
 * @param configuration - Active tag vocabulary.
 * @returns Suggestions, or undefined outside a supported value position.
 */
export function completeCustomBlockValue(
  comment: string,
  offset: number,
  configuration: CssDocConfiguration,
): CustomBlockValueCompletion | undefined {
  const context = findTypedCustomBlock(comment, offset, configuration);
  if (!context) return undefined;
  const { block, occurrence } = context;
  const descriptor = occurrence.declaration.value;
  const range = valueRange(comment, offset, block, occurrence);
  if (!range) return undefined;
  const selected = descriptor.kind === "list" ? listItemRange(comment, range, offset) : range;
  if (!selected) return undefined;
  const values = valueSuggestions(descriptor.kind === "list" ? descriptor.items : descriptor);
  return values.length > 0 ? { ...selected, values } : undefined;
}
