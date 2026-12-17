import { WHITESPACE_RUN } from "@cssdoc/regex";
import { ident } from "css-tree/utils";

import { parsePartPseudoArg, removeHeaderMetadata } from "./grammar/headers.ts";
import { scanSelectorHeaderMetadata } from "./inline.ts";
import type { CssDocEntry, CssPart, CssPseudoElement } from "./model.ts";
import { selectorKey, type SelectorKey } from "./selector-identity.ts";

/** Extracts a prose header's subject without metadata. */
export function headerSubject(header: string): string {
  const end = header.search(WHITESPACE_RUN);
  if (end < 0) return "";
  const subject = header.slice(end).trim();
  return removeHeaderMetadata(subject, scanSelectorHeaderMetadata(subject)).trim();
}

/** Combines a part's CSS identity with the identity of its native pseudo-element. */
export function partPseudoKey(part: CssPart, pseudo: CssPseudoElement): SelectorKey {
  return partSurfaceKey(
    part,
    pseudo.selector ?? `::${ident.encode(pseudo.name)}`,
    "pseudo-element",
  );
}

/** Combines a part's CSS selector identity with a selected surface identity. */
export function partSurfaceKey(
  part: CssPart,
  selector: string,
  kind: "pseudo-element" | "state",
): SelectorKey {
  const owner = selectorKey(part.selector ?? `.${ident.encode(part.name)}`, "part");
  const surface = selectorKey(selector, kind);
  return owner.status === "valid" && surface.status === "valid"
    ? { status: "valid", key: JSON.stringify([owner.key, surface.key]) }
    : { status: "invalid" };
}

/**
 * Renders the CSS selectors for a part and one of its pseudo-elements.
 *
 * @param part - Owning part.
 * @param pseudo - Part-owned pseudo-element.
 * @returns The qualified CSS selector, independent of documentation aliases.
 */
export function partPseudoSelector(part: CssPart, pseudo: CssPseudoElement): string {
  return `${part.selector ?? `.${ident.encode(part.name)}`}${pseudo.selector ?? `::${ident.encode(pseudo.name)}`}`;
}

/**
 * Lists part-owned pseudo-elements with their owner and CSS selector.
 *
 * @param parts - Parts of a record.
 * @returns One item for each part-owned pseudo-element.
 */
export function partPseudoSurfaces(parts: readonly CssPart[]): Array<{
  part: CssPart;
  pseudo: CssPseudoElement;
  selector: string;
}> {
  return parts.flatMap((part) =>
    (part.pseudoElements ?? []).map((pseudo) => ({
      part,
      pseudo,
      selector: partPseudoSelector(part, pseudo),
    })),
  );
}

/** Resolves a part documentation name or selector without choosing among collisions. */
export function partOwnersForSubject(parts: readonly CssPart[], subject: string): CssPart[] {
  const selector = [".", "#", "[", ":"].some((prefix) => subject.startsWith(prefix));
  const key = selector ? selectorKey(subject, "part") : undefined;
  return parts.filter((part) => {
    if (!selector) return part.name === subject;
    const candidate = selectorKey(part.selector ?? `.${ident.encode(part.name)}`, "part");
    return key?.status === "valid" && candidate.status === "valid" && key.key === candidate.key;
  });
}

/** Result of resolving a part-qualified pseudo-element against CSS-backed model surfaces. */
export type PartPseudoResolution =
  | { status: "resolved"; part: CssPart; pseudo: CssPseudoElement }
  | { status: "missing" | "ambiguous" | "invalid-subject" };

/**
 * Resolves a qualified pseudo against unique part and CSS pseudo identities.
 *
 * @param parts - CSS-backed parts from one record.
 * @param owner - A part selector or documentation name.
 * @param pseudo - The CSS pseudo-element name without its leading colons.
 * @returns The unique matching surface or its failure status.
 */
export function resolvePartPseudoSubject(
  parts: readonly CssPart[],
  owner: string,
  pseudo: string,
): PartPseudoResolution {
  const owners = partOwnersForSubject(parts, owner);
  if (owners.length === 0) return { status: "missing" };
  if (owners.length !== 1) return { status: "ambiguous" };
  const part = owners[0];
  const target = partPseudoKey(part, { name: pseudo });
  if (target.status !== "valid") return { status: "invalid-subject" };
  const candidates = (part.pseudoElements ?? []).filter((item) => {
    const key = partPseudoKey(part, item);
    return key.status === "valid" && key.key === target.key;
  });
  if (candidates.length === 0) return { status: "missing" };
  if (candidates.length !== 1) return { status: "ambiguous" };
  return { status: "resolved", part, pseudo: candidates[0] };
}

/** Resolves an authored part pseudo subject without guessing between owners. */
export function partPseudoBodyKey(
  entry: CssDocEntry,
  body: NonNullable<CssDocEntry["prose"]>[number],
): SelectorKey {
  const parsed = parsePartPseudoArg(headerSubject(body.header));
  if (!parsed) return { status: "invalid" };
  return partSubjectKey(entry, parsed.owner, `::${ident.encode(parsed.pseudo)}`, "pseudo-element");
}

/** Resolves an authored owner and surface to a unique CSS identity. */
export function partSubjectKey(
  entry: CssDocEntry,
  owner: string,
  selector: string,
  kind: "pseudo-element" | "state",
): SelectorKey {
  const owners = partOwnersForSubject(entry.parts, owner);
  return owners.length === 1 ? partSurfaceKey(owners[0], selector, kind) : { status: "invalid" };
}
