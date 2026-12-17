import type { CssDocIndex, RecordInfo } from "@cssdoc/index";

import { offsetsOfSpan } from "./position.ts";

/** Finds the record whose documentation comment contains an offset. */
export function authoringRecordAt(
  text: string,
  offset: number,
  index: CssDocIndex,
): { info: RecordInfo; start: number; end: number } | undefined {
  for (const info of index.records) {
    if (!info.docCommentSpan) continue;
    const { start, end } = offsetsOfSpan(text, info.docCommentSpan);
    if (start <= offset && offset < end) return { info, start, end };
  }
  return undefined;
}
