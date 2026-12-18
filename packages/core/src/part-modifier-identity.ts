import { parsePartModifierArg } from "./grammar/headers.ts";
import type { CssDocEntry, CssModifier, CssPart } from "./model.ts";
import {
  headerSubject,
  partSubjectKey,
  partSurfaceKey,
  resolvePartSurfaceSubject,
} from "./part-pseudo-identity.ts";
import { classSelector, selectorKey, type SelectorKey } from "./selector-identity.ts";

/** Combines a part's CSS identity with its modifier identity. */
export function partModifierKey(part: CssPart, modifier: CssModifier): SelectorKey {
  return partSurfaceKey(part, modifier.selector ?? classSelector(modifier.name), "modifier");
}

/** Resolves private modifier prose to its owner-aware CSS identity. */
export function partModifierBodyKey(
  entry: CssDocEntry,
  body: NonNullable<CssDocEntry["prose"]>[number],
): SelectorKey {
  const subject = headerSubject(body.header);
  const qualified = parsePartModifierArg(subject);
  if (qualified) return partSubjectKey(entry, qualified.owner, qualified.modifier, "modifier");
  const target = selectorKey(subject, "modifier");
  if (target.status !== "valid") return target;
  const matches = entry.parts.flatMap((part) =>
    (part.modifiers ?? []).flatMap((modifier) => {
      const selector = selectorKey(modifier.selector ?? classSelector(modifier.name), "modifier");
      return selector.status === "valid" && selector.key === target.key
        ? [partModifierKey(part, modifier)]
        : [];
    }),
  );
  return matches.length === 1 ? matches[0] : { status: "invalid" };
}

/** Result of resolving an owner-qualified modifier. */
export type PartModifierResolution =
  | { status: "resolved"; part: CssPart; modifier: CssModifier }
  | { status: "missing" | "ambiguous" | "invalid-subject" };

/**
 * Resolves a modifier on one uniquely identified CSS-backed part.
 *
 * @param parts - Parts in the record.
 * @param owner - A part selector or documentation name.
 * @param selector - A modifier selector.
 * @returns The matching modifier or a failure status.
 */
export function resolvePartModifierSubject(
  parts: readonly CssPart[],
  owner: string,
  selector: string,
): PartModifierResolution {
  const found = resolvePartSurfaceSubject(
    parts,
    owner,
    selector,
    "modifier",
    (part) => part.modifiers ?? [],
    (modifier) => modifier.selector ?? classSelector(modifier.name),
  );
  return found.status === "resolved"
    ? { status: "resolved", part: found.part, modifier: found.item }
    : found;
}
