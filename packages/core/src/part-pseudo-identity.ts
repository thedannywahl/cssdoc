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
  const owner = selectorKey(part.selector ?? `.${part.name}`, "part");
  const surface = selectorKey(
    pseudo.selector ?? `::${ident.encode(pseudo.name)}`,
    "pseudo-element",
  );
  return owner.status === "valid" && surface.status === "valid"
    ? { status: "valid", key: JSON.stringify([owner.key, surface.key]) }
    : { status: "invalid" };
}

/** Resolves an authored part pseudo subject without guessing between owners. */
export function partPseudoBodyKey(
  entry: CssDocEntry,
  body: NonNullable<CssDocEntry["prose"]>[number],
): SelectorKey {
  const parsed = parsePartPseudoArg(headerSubject(body.header));
  if (!parsed) return { status: "invalid" };
  const selector = [".", "#", "[", ":"].some((prefix) => parsed.owner.startsWith(prefix));
  const key = selector ? selectorKey(parsed.owner, "part") : undefined;
  const owners = entry.parts.filter((part) => {
    if (!selector) return part.name === parsed.owner;
    const candidate = selectorKey(part.selector ?? `.${part.name}`, "part");
    return key?.status === "valid" && candidate.status === "valid" && key.key === candidate.key;
  });
  return owners.length === 1
    ? partPseudoKey(owners[0], { name: parsed.pseudo })
    : { status: "invalid" };
}
