import { COMMENT_END_TEXT } from "@cssdoc/regex";

/** An edit expressed as offsets in the current document text. */
interface CssDocEdit {
  start: number;
  end: number;
  newText: string;
}

/** Converts pre-edit change offsets into ranges in the updated document. */
export function changedRanges(
  changes: ReadonlyArray<{ rangeOffset: number; rangeLength: number; text: string }>,
): Array<{ start: number; end: number }> {
  let delta = 0;
  return [...changes]
    .toSorted((a, b) => a.rangeOffset - b.rangeOffset)
    .map((change) => {
      const start = change.rangeOffset + delta;
      delta += change.text.length - change.rangeLength;
      return { start, end: start + change.text.length };
    });
}

/** Matches the first body line that identifies a CSSDoc record comment. */
const RECORD_TAG = /^\s*(?:\*\s*)?@(?:component|name|utility|declaration)\s+\S+/u;

/** Returns the start offset of the line containing a document offset. */
const lineStart = (text: string, offset: number): number => {
  const newline = text.lastIndexOf("\n", offset - 1);
  return newline === -1 ? 0 : newline + 1;
};

/** Returns the exclusive end offset of the line starting at the given offset. */
const lineEnd = (text: string, start: number): number => {
  const newline = text.indexOf("\n", start);
  return newline === -1 ? text.length : newline;
};

/** Extracts the leading indentation from the line containing an offset. */
const lineIndent = (text: string, offset: number): string => {
  const start = lineStart(text, offset);
  const line = text.slice(start, lineEnd(text, start));
  return line.slice(0, line.length - line.trimStart().length);
};

/** Checks whether a comment body line begins with a supported record tag. */
const isCssDocRecord = (line: string): boolean => RECORD_TAG.test(line);

/** Finds the end of the record line immediately following a doc-comment opener. */
function recordLineEnd(text: string, openerStart: number): number | undefined {
  const bodyStart = text.indexOf("\n", openerStart + 3);
  if (bodyStart === -1) return undefined;
  const recordStart = bodyStart + 1;
  const recordEnd = lineEnd(text, recordStart);
  return isCssDocRecord(text.slice(recordStart, recordEnd)) ? recordEnd : undefined;
}

/** Creates an insertion that closes the doc comment after its continuation lines. */
function closingCommentEdit(
  text: string,
  recordEnd: number,
  indent: string,
  newline: string,
): CssDocEdit {
  // Continuation lines stay inside the comment; following CSS stays outside it.
  let bodyEnd = recordEnd + 1;
  while (bodyEnd < text.length) {
    const end = lineEnd(text, bodyEnd);
    const line = text.slice(bodyEnd, end).trim();
    if (line !== "" && !line.startsWith("*")) break;
    bodyEnd = end + 1;
  }
  const insertAt = Math.min(bodyEnd, text.length);
  return {
    start: insertAt,
    end: insertAt,
    newText:
      insertAt < text.length
        ? `${indent} ${COMMENT_END_TEXT}${newline}`
        : `${text.endsWith("\n") ? "" : newline}${indent} ${COMMENT_END_TEXT}`,
  };
}

/** Creates replacements that format blank lines within a CSSDoc comment. */
function blankLineEdits(
  text: string,
  recordEnd: number,
  closeStart: number,
  indent: string,
): CssDocEdit[] {
  const edits: CssDocEdit[] = [];
  let current = recordEnd + 1;
  while (current < closeStart) {
    const end = lineEnd(text, current);
    if (text.slice(current, end).trim() === "") {
      const contentEnd = text[end - 1] === "\r" ? end - 1 : end;
      edits.push({ start: current, end: contentEnd, newText: `${indent} * ` });
    }
    current = end + 1;
  }
  return edits;
}

/** Checks whether an updated range intersects a comment, including an unfinished comment's end. */
function commentHasChange(
  changes: ReadonlyArray<{ start: number; end: number }> | undefined,
  start: number,
  closeStart: number,
  length: number,
): boolean {
  if (!changes) return true;
  const end = closeStart === -1 ? length : closeStart + COMMENT_END_TEXT.length;
  return changes.some(
    (change) =>
      (change.start < end || (closeStart === -1 && change.start === end)) && change.end >= start,
  );
}

/** Computes formatting edits for one recognized comment. */
function commentEdits(
  text: string,
  openerStart: number,
  formatBlankLines: boolean,
  changes: ReadonlyArray<{ start: number; end: number }> | undefined,
): CssDocEdit[] {
  const recordEnd = recordLineEnd(text, openerStart);
  if (recordEnd === undefined) return [];
  const closeStart = text.indexOf(COMMENT_END_TEXT, recordEnd);
  if (!commentHasChange(changes, openerStart, closeStart, text.length)) return [];
  const indent = lineIndent(text, openerStart);
  const newline = text.slice(openerStart, recordEnd + 1).includes("\r\n") ? "\r\n" : "\n";
  if (closeStart === -1) return [closingCommentEdit(text, recordEnd, indent, newline)];
  return formatBlankLines ? blankLineEdits(text, recordEnd, closeStart, indent) : [];
}

/**
 * Find edits needed after a document change. Only the first body line of a `/**` block can identify it
 * as CSSDoc, which keeps TSDoc and ordinary block comments out of the formatter.
 */
export function cssDocEdits(
  text: string,
  formatBlankLines: boolean,
  changes?: ReadonlyArray<{ start: number; end: number }>,
): CssDocEdit[] {
  const edits: CssDocEdit[] = [];
  const opener = /\/\*\*/gu;
  let match: RegExpExecArray | null;

  while ((match = opener.exec(text))) {
    edits.push(...commentEdits(text, match.index, formatBlankLines, changes));
  }

  return edits;
}
