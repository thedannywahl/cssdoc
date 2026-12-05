import type { AuthoredDocTag } from "@cssdoc/index";

/** Whether record visibility metadata appears before its name. */
export function privateMetadataBeforeRecordName(
  tag: AuthoredDocTag,
  metadata: AuthoredDocTag["headerMetadata"][number],
): boolean {
  if (
    metadata.tag !== "private" ||
    !["component", "utility", "declaration"].includes(tag.canonicalName ?? "")
  ) {
    return false;
  }
  let start = tag.name.length + 1;
  for (const previous of tag.headerMetadata) {
    if (previous.start >= metadata.start) break;
    if (tag.headerText.slice(start, previous.start).trim()) return false;
    start = previous.end;
  }
  return !tag.headerText.slice(start, metadata.start).trim();
}
