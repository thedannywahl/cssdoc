import { COMMENT_END_TEXT } from "@cssdoc/regex";

/** An edit expressed as offsets in the current document text. */
interface CssDocEdit {
  start: number;
  end: number;
  newText: string;
}

const RECORD_TAG = /^\s*(?:\*\s*)?@(?:component|name|utility|declaration)\s+\S+/u;

const lineStart = (text: string, offset: number): number => {
  const newline = text.lastIndexOf("\n", offset - 1);
  return newline === -1 ? 0 : newline + 1;
};

const lineEnd = (text: string, start: number): number => {
  const newline = text.indexOf("\n", start);
  return newline === -1 ? text.length : newline;
};

const lineIndent = (text: string, offset: number): string => {
  const start = lineStart(text, offset);
  const line = text.slice(start, lineEnd(text, start));
  return line.slice(0, line.length - line.trimStart().length);
};

const isCssDocRecord = (line: string): boolean => RECORD_TAG.test(line);

function recordLineEnd(text: string, openerStart: number): number | undefined {
  const bodyStart = text.indexOf("\n", openerStart + 3);
  if (bodyStart === -1) return undefined;
  const recordStart = bodyStart + 1;
  const recordEnd = lineEnd(text, recordStart);
  return isCssDocRecord(text.slice(recordStart, recordEnd)) ? recordEnd : undefined;
}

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
      edits.push({ start: current, end, newText: `${indent} * ` });
    }
    current = end + 1;
  }
  return edits;
}

/**
 * Find edits needed after a document change. Only the first body line of a `/**` block can identify it
 * as CSSDoc, which keeps TSDoc and ordinary block comments out of the formatter.
 */
export function cssDocEdits(text: string, formatBlankLines: boolean): CssDocEdit[] {
  const edits: CssDocEdit[] = [];
  const opener = /\/\*\*/gu;
  let match: RegExpExecArray | null;

  while ((match = opener.exec(text))) {
    const openerStart = match.index;
    const recordEnd = recordLineEnd(text, openerStart);
    if (recordEnd === undefined) continue;

    const closeStart = text.indexOf(COMMENT_END_TEXT, recordEnd);
    const indent = lineIndent(text, openerStart);
    const newline = text.includes("\r\n") ? "\r\n" : "\n";

    if (closeStart === -1) {
      edits.push(closingCommentEdit(text, recordEnd, indent, newline));
      continue;
    }

    if (!formatBlankLines) continue;
    edits.push(...blankLineEdits(text, recordEnd, closeStart, indent));
  }

  return edits;
}
