import { parsePartStateArg } from "./grammar/headers.ts";
import type { CssDocEntry, CssPart, CssState } from "./model.ts";
import {
  headerSubject,
  partSubjectKey,
  partSurfaceKey,
  partSurfaceSelector,
  partSurfaces,
  resolvePartSurfaceSubject,
} from "./part-pseudo-identity.ts";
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

/** Result of resolving an authored part-qualified state. */
export type PartStateResolution =
  | { status: "resolved"; part: CssPart; state: CssState }
  | { status: "missing" | "ambiguous" | "invalid-subject" };

/**
 * Resolves a state against a unique CSS-backed part and state identity.
 *
 * @param parts - CSS-backed parts from one record.
 * @param owner - A part selector or documentation name.
 * @param selector - A state selector.
 * @returns The unique matching surface or its failure status.
 */
export function resolvePartStateSubject(
  parts: readonly CssPart[],
  owner: string,
  selector: string,
): PartStateResolution {
  const found = resolvePartSurfaceSubject(
    parts,
    owner,
    selector,
    "state",
    (part) => part.states ?? [],
    stateSelector,
  );
  return found.status === "resolved"
    ? { status: "resolved", part: found.part, state: found.item }
    : found;
}

/**
 * Formats the CSS selector for a state on a part.
 *
 * @param part - Owning part.
 * @param state - Part-owned state.
 * @returns The qualified CSS selector.
 */
export function partStateSelector(part: CssPart, state: CssState): string {
  return partSurfaceSelector(part, stateSelector(state));
}

/** A CSS-backed state together with its owner and selector. */
interface PartStateSurface {
  part: CssPart;
  state: CssState;
  selector: string;
}

/**
 * Lists part-owned states with their owner and CSS selector.
 *
 * @param parts - Parts of a record.
 * @returns One item for each part-owned state.
 */
export function partStateSurfaces(parts: readonly CssPart[]): PartStateSurface[] {
  return partSurfaces(parts, (part) => part.states ?? [], partStateSelector).map(
    ({ part, item, selector }) => ({ part, state: item, selector }),
  );
}
