import { recordCommentOffset, sourceLineStarts } from "@cssdoc/embedded";

import type { EstreeRecordOwner } from "./record-owners.ts";

/** Groups record owners by their containing template. */
export function recordsByTemplate(
  owners: readonly EstreeRecordOwner[],
): Map<number, EstreeRecordOwner[]> {
  const grouped = new Map<number, EstreeRecordOwner[]>();
  for (const owner of owners) {
    const { start } = owner.template;
    const matches = grouped.get(start);
    if (matches) matches.push(owner);
    else grouped.set(start, [owner]);
  }
  return grouped;
}

/** Indexes template owners and looks up an unambiguous owner for an interpolation. */
export function indexReferenceOwners(
  source: string,
  owners: readonly EstreeRecordOwner[],
): {
  grouped: Map<number, EstreeRecordOwner[]>;
  ownerAt: (start: number, end: number) => EstreeRecordOwner | undefined;
} {
  const grouped = recordsByTemplate(owners);
  const templates = [...grouped.values()]
    .map(([owner]) => owner)
    .sort((a, b) => a.template.start - b.template.start);
  const starts = sourceLineStarts(source);
  return {
    grouped,
    ownerAt: (start: number, end: number): EstreeRecordOwner | undefined => {
      let low = 0;
      let high = templates.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (templates[middle].template.start <= start) low = middle + 1;
        else high = middle;
      }
      const owner: EstreeRecordOwner | undefined = templates[low - 1];
      if (
        owner === undefined ||
        end > owner.template.end ||
        grouped.get(owner.template.start)?.length !== 1 ||
        recordCommentOffset(source, starts, owner.entry.source) > start
      ) {
        return undefined;
      }
      return owner;
    },
  };
}
