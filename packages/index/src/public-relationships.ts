import type { CssDocEntry } from "@cssdoc/core";

import type { PublicModelOptions } from "./public-model.ts";
import { resolveRecordReference } from "./reference.ts";

/** Removes references whose target is internal or cannot be safely resolved. */
export function projectPublicRelationships(
  entry: CssDocEntry,
  original: CssDocEntry,
  options: PublicModelOptions,
): CssDocEntry {
  if (options.includeInternal) return entry;
  const hiddenRelated = new Set<string>();
  const related = entry.related.filter((item, index) => {
    const visible = relationshipIsVisible(
      item.name,
      original,
      `related[${index}]`,
      options,
      item.inheritedFrom,
    );
    if (!visible) hiddenRelated.add(item.name);
    return visible;
  });
  const members = entry.members?.filter((name) =>
    relationshipIsVisible(name, original, "members", options),
  );
  const memberDeclarations = entry.memberDeclarations?.filter(({ name }) =>
    relationshipIsVisible(name, original, "memberDeclarations", options),
  );
  const memberOf =
    entry.memberOf && relationshipIsVisible(entry.memberOf.component, original, "memberOf", options)
      ? entry.memberOf
      : undefined;
  const prose = entry.prose?.filter((body) => {
    if (body.tag !== "related") return true;
    const name = body.header.slice("@related".length).trim();
    return !hiddenRelated.has(name.startsWith(".") ? name.slice(1) : name);
  });
  const result = { ...entry, related };
  if (members) result.members = members;
  if (memberDeclarations) result.memberDeclarations = memberDeclarations;
  if (memberOf) result.memberOf = memberOf;
  else delete result.memberOf;
  if (prose) result.prose = prose;
  return result;
}

/** Resolves relationship names in their author's workspace or inherited provider scope. */
function relationshipIsVisible(
  name: string,
  entry: CssDocEntry,
  path: string,
  options: PublicModelOptions,
  origin?: CssDocEntry["inheritedFrom"],
): boolean {
  const lookup = options.lookupFor({
    entry,
    path,
    inheritedFrom: origin?.name,
    inheritedFromFile: origin?.file,
    ...(origin?.providerId ? { inheritedFromProvider: origin.providerId } : {}),
  });
  const result = resolveRecordReference({ name, scope: { kind: "workspace" } }, lookup);
  if (result.status === "missing") return true;
  if (result.status === "unavailable") return false;
  const candidates = result.status === "resolved" ? [result.candidate] : result.candidates;
  return candidates.every((candidate) => candidate.record.entry.visibility !== "internal");
}
