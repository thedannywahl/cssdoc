import { parsePartStateArg } from "./grammar/headers.ts";
import type { CssDocEntry, CssPart, CssState } from "./model.ts";
import { headerSubject, partSubjectKey, partSurfaceKey } from "./part-pseudo-identity.ts";
import type { SelectorKey } from "./selector-identity.ts";
import { stateSelector } from "./state.ts";

/** Combines the CSS identities of an owning part and its state. */
export function partStateKey(part: CssPart, state: CssState): SelectorKey {
  return partSurfaceKey(part, stateSelector(state), "state");
}

/** Resolves an authored part state body without guessing between owners. */
export function partStateBodyKey(
  entry: CssDocEntry,
  body: NonNullable<CssDocEntry["prose"]>[number],
): SelectorKey {
  const parsed = parsePartStateArg(headerSubject(body.header));
  if (!parsed) return { status: "invalid" };
  return partSubjectKey(entry, parsed.owner, parsed.state, "state");
}
