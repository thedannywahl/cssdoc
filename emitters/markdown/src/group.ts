import type { CssDocEntry, CssRecordKind } from "@cssdoc/core";

/** Sidebar/index groups, in display order. Only kinds with records appear. */
export const KIND_GROUPS: ReadonlyArray<{
  /** Record kind assigned to this group. */
  kind: CssRecordKind;
  /** Group label shown in the index and sidebar. */
  label: string;
}> = [
  { kind: "component", label: "Components" },
  { kind: "utility", label: "Utilities" },
  { kind: "declaration", label: "Declarations" },
];

/** One sidebar/index group: a display label and the records under it (name-sorted, from `entries`). */
export interface EntryGroup {
  /** Group label shown in the index and sidebar. */
  label: string;
  /** Records in this group, sorted by name. */
  entries: CssDocEntry[];
}

/** Adds a record to its authored or kind-based display group. */
function addEntryToGroup(
  byLabel: Map<string, CssDocEntry[]>,
  kindLabel: Map<CssRecordKind, string>,
  entry: CssDocEntry,
): void {
  // An empty `@group` (a bare tag) is treated as absent, matching the per-page meta line's truthy check.
  const label = entry.group || kindLabel.get(entry.kind) || entry.kind;
  const bucket = byLabel.get(label);
  if (bucket) bucket.push(entry);
  else byLabel.set(label, [entry]);
}

/** Combines explicit group order with kind and authored groups. */
function orderedGroupLabels(
  groups: readonly string[] | undefined,
  customLabels: Iterable<string>,
): string[] {
  const order = new Set(groups);
  for (const group of KIND_GROUPS) order.add(group.label);
  for (const label of customLabels) order.add(label);
  return [...order];
}

/**
 * Bucket records into display groups for the sidebar and index. A record with `@group Foo` joins a group
 * labelled `Foo`; a record without one falls back to its {@link KIND_GROUPS} kind label. Order: any
 * `groups` labels first (in that order), then the kind groups in {@link KIND_GROUPS} order, then any
 * remaining custom groups in first-appearance order. Empty groups are dropped. A custom `@group` value
 * equal to a kind label merges into that kind group.
 *
 * Records are name-sorted internally, so the result is deterministic regardless of input order — both
 * within each group and across the first-appearance custom groups. (`buildCssApi` already name-sorts;
 * this keeps direct callers of {@link buildSidebar}/{@link renderIndex} consistent with it.)
 *
 * @param entries - The records to group.
 * @param groups - Optional explicit label order; see {@link RenderIndexOptions.groups}.
 * @returns The non-empty groups, in display order.
 */
export function groupEntries(
  entries: readonly CssDocEntry[],
  groups?: readonly string[],
): EntryGroup[] {
  const kindLabel = new Map(KIND_GROUPS.map((g) => [g.kind, g.label]));
  const byLabel = new Map<string, CssDocEntry[]>();
  for (const entry of [...entries].toSorted((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  )) {
    addEntryToGroup(byLabel, kindLabel, entry);
  }
  return orderedGroupLabels(groups, byLabel.keys()).flatMap((label) => {
    const grouped = byLabel.get(label);
    return grouped ? [{ label, entries: grouped }] : [];
  });
}
