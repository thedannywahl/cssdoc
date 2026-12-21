import type { CssDocEntry, CssInheritedDescription, CssPart } from "./model.ts";
import { partModifierBodyKey, partModifierKey } from "./part-modifier-identity.ts";
import { headerSubject, partPseudoBodyKey, partPseudoKey } from "./part-pseudo-identity.ts";
import { partStateBodyKey, partStateKey } from "./part-state-identity.ts";
import {
  indeterminatePreludeKeys,
  queryKey,
  supportsKey,
  type QueryKey,
  type SupportsKey,
} from "./query-normalization.ts";
import {
  identifierKey,
  scopeKey,
  selectorKey,
  type SelectorKey,
} from "./selector-normalization.ts";
import { stateSelector } from "./state.ts";

/** Surface prose and its inheritance origin. */
type Surface = { description?: string; inheritedDescription?: CssInheritedDescription };
/** One authored or inherited prose body. */
type ProseBody = NonNullable<CssDocEntry["prose"]>[number];
/** Normalized key for matching an inherited surface. */
type Key = SelectorKey | QueryKey | SupportsKey;
/** Copies matching surface descriptions for one tag. */
type Inherit = <T extends Surface>(
  local: readonly T[],
  inherited: readonly T[],
  key: (item: T) => Key,
  tag: string,
  kind?: "media" | "container" | "supports",
  bodyKeyFor?: (body: ProseBody) => Key,
) => T[];

/** Tags whose prose can describe CSS-derived surfaces. */
const SURFACE_TAGS = new Set([
  "modifier",
  "part",
  "csspart",
  "pseudo",
  "cssstate",
  "slot",
  "token",
  "property",
  "function",
  "keyframes",
  "layer",
  "media",
  "container",
  "supports",
  "scope",
]);

/** Whether this source body describes a named surface rather than general record prose. */
export function isSurfaceProse(body: ProseBody): boolean {
  if (!SURFACE_TAGS.has(body.tag)) return false;
  return body.tag !== "token" || headerSubject(body.header) !== "";
}

/** Normalizes a prose subject according to its surface kind. */
function bodyKey(body: ProseBody): Key {
  const subject = headerSubject(body.header);
  switch (body.tag) {
    case "modifier":
    case "part":
    case "cssstate":
      return selectorKey(subject, body.tag === "cssstate" ? "state" : body.tag);
    case "scope":
      return scopeKey(subject);
    case "supports":
      return supportsKey(subject);
    case "media":
    case "container":
      return queryKey(subject, body.tag);
    default:
      return namedKey(subject, body.tag === "layer", body.tag === "slot");
  }
}

/** Normalizes the name of a non-selector surface. */
function namedKey(name: string, layer = false, empty = false): Key {
  const parts = identifierKey(name, layer, empty);
  return parts ? { status: "valid", key: JSON.stringify(parts) } : { status: "invalid" };
}

/** Finds a unique inherited surface only when all keys are determinate. */
function uniqueMatch<T>(
  local: readonly T[],
  base: readonly T[],
  index: number,
  key: (item: T) => Key,
  conditionKind?: "media" | "container" | "supports",
): T | undefined {
  const localKeys = local.map((item) => key(item));
  const baseKeys = base.map((item) => key(item));
  const target = localKeys[index];
  if (target.status !== "valid") return undefined;
  const candidates = base.flatMap((item, i) => {
    const candidate = baseKeys[i];
    return candidate.status === "valid" && candidate.key === target.key ? [item] : [];
  });
  const ambiguous = [...localKeys, ...baseKeys].some(
    (candidate) =>
      candidate.status !== "valid" ||
      (candidate.key !== target.key && indeterminatePreludeKeys(candidate, target, conditionKind)),
  );
  if (
    ambiguous ||
    localKeys.filter((item) => item.status === "valid" && item.key === target.key).length !== 1 ||
    candidates.length !== 1
  ) {
    return undefined;
  }
  return candidates[0];
}

/** Records matching prose bodies and whether any relevant body is private. */
function selectedSurfaceBodies(
  entry: CssDocEntry,
  tag: string,
  description: string,
  target: Key,
  selected: Set<ProseBody>,
  bodyKeyFor: (body: ProseBody) => Key = bodyKey,
): boolean {
  let isPrivate = false;
  const bodies = (entry.prose ?? []).filter(
    (body) => body.tag === tag && body.text.trim() === description.trim(),
  );
  for (const body of bodies) {
    const subject = bodyKeyFor(body);
    const matches = matchingSurfaceKey(subject, target);
    if (matches) selected.add(body);
    if (body.private && (matches || subject.status !== "valid")) isPrivate = true;
  }
  return isPrivate;
}

/** Compares two valid normalized surface keys. */
function matchingSurfaceKey(subject: Key, target: Key): boolean {
  return subject.status === "valid" && target.status === "valid" && target.key === subject.key;
}

/** Copies descriptions and provenance for uniquely matching surfaces. */
function surfaceDescription<T extends Surface>(
  local: readonly T[],
  base: readonly T[],
  key: (item: T) => Key,
  entry: CssDocEntry,
  providerId: string | undefined,
  tag: string,
  selectedBodies: Set<ProseBody>,
  origin: (
    entry: CssDocEntry,
    previous: CssDocEntry["inheritedFrom"] | undefined,
    providerId: string | undefined,
  ) => NonNullable<CssDocEntry["inheritedFrom"]>,
  conditionKind?: "media" | "container" | "supports",
  bodyKeyFor?: (body: ProseBody) => Key,
): T[] {
  return local.map((surface, index) => {
    if (surface.description?.trim()) return surface;
    const match = uniqueMatch(local, base, index, key, conditionKind);
    if (!match?.description?.trim()) return surface;
    const previous = match.inheritedDescription;
    const privateBody = selectedSurfaceBodies(
      entry,
      tag,
      match.description,
      key(match),
      selectedBodies,
      bodyKeyFor,
    );
    const isPrivate =
      previous?.private ||
      privateBody ||
      (entry.visibility === "internal" && previous === undefined);
    return {
      ...surface,
      description: match.description,
      inheritedDescription: {
        ...origin(entry, previous, providerId),
        ...(isPrivate ? { private: true } : {}),
      },
    };
  });
}

/** Copies prose only onto uniquely matching existing CSS surfaces. */
export function inheritSurfaceDescriptions(
  copy: CssDocEntry,
  base: CssDocEntry,
  providerId: string | undefined,
  origin: (
    entry: CssDocEntry,
    previous: CssDocEntry["inheritedFrom"] | undefined,
    providerId: string | undefined,
  ) => NonNullable<CssDocEntry["inheritedFrom"]>,
): ReadonlySet<ProseBody> {
  const selectedBodies = new Set<ProseBody>();
  const inherit = <T extends Surface>(
    local: readonly T[],
    inherited: readonly T[],
    key: (item: T) => Key,
    tag: string,
    kind?: "media" | "container" | "supports",
    bodyKeyFor?: (body: ProseBody) => Key,
  ) =>
    surfaceDescription(
      local,
      inherited,
      key,
      base,
      providerId,
      tag,
      selectedBodies,
      origin,
      kind,
      bodyKeyFor,
    );
  inheritSelectorDescriptions(copy, base, inherit);
  inheritNamedDescriptions(copy, base, inherit);
  inheritConditionDescriptions(copy, base, inherit);
  return selectedBodies;
}

/** Normalizes the selector used to match inherited parts. */
const partKey = (item: CssPart): Key => selectorKey(item.selector ?? `.${item.name}`, "part");

/** Inherits descriptions for selector-based surfaces and nested part modifiers. */
function inheritSelectorDescriptions(copy: CssDocEntry, base: CssDocEntry, inherit: Inherit): void {
  copy.modifiers = inherit(
    copy.modifiers,
    base.modifiers,
    (item) => selectorKey(item.selector ?? `.${item.name}`, "modifier"),
    "modifier",
  );
  copy.parts = inherit(copy.parts, base.parts, partKey, "part");
  copy.parts = inheritPartMembers(copy.parts, base, inherit);
  copy.states = inherit(
    copy.states,
    base.states,
    (item) => selectorKey(stateSelector(item), "state"),
    "cssstate",
  );
}

/** Inherits only members of locally present, uniquely matching parts. */
function inheritPartMembers(parts: CssPart[], base: CssDocEntry, inherit: Inherit): CssPart[] {
  return parts.map((part, index, all) => {
    if (!part.modifiers && !part.pseudoElements && !part.states) return part;
    const inheritedPart = uniqueMatch(all, base.parts, index, partKey);
    if (!inheritedPart) return part;
    const copy = { ...part };
    if (part.modifiers) {
      copy.modifiers = inheritPartMemberList(
        part.modifiers,
        inheritedPart.modifiers,
        inherit,
        (item) => partModifierKey(part, item),
        "modifier",
        (body) => partModifierBodyKey(base, body),
      );
    }
    if (part.pseudoElements) {
      copy.pseudoElements = inheritPartMemberList(
        part.pseudoElements,
        inheritedPart.pseudoElements,
        inherit,
        (item) => partPseudoKey(part, item),
        "pseudo",
        (body) => partPseudoBodyKey(base, body),
      );
    }
    if (part.states) {
      copy.states = inheritPartMemberList(
        part.states,
        inheritedPart.states,
        inherit,
        (item) => partStateKey(part, item),
        "cssstate",
        (body) => partStateBodyKey(base, body),
      );
    }
    return copy;
  });
}

/** Retains local members when the inherited part has no corresponding surface list. */
function inheritPartMemberList<T extends Surface>(
  local: T[],
  inherited: T[] | undefined,
  inherit: Inherit,
  key: (item: T) => Key,
  tag: string,
  bodyKeyFor: (body: ProseBody) => Key,
): T[] {
  return inherited ? inherit(local, inherited, key, tag, undefined, bodyKeyFor) : local;
}

/** Inherits descriptions for named CSS surfaces. */
function inheritNamedDescriptions(copy: CssDocEntry, base: CssDocEntry, inherit: Inherit): void {
  copy.shadowParts = inherit(
    copy.shadowParts,
    base.shadowParts,
    (item) => namedKey(item.name),
    "csspart",
  );
  copy.pseudoElements = inherit(
    copy.pseudoElements,
    base.pseudoElements,
    (item) => namedKey(item.name),
    "pseudo",
  );
  copy.slots = inherit(copy.slots, base.slots, (item) => namedKey(item.name, false, true), "slot");
  copy.cssPropertiesConsumed = inherit(
    copy.cssPropertiesConsumed,
    base.cssPropertiesConsumed,
    (item) => namedKey(item.name),
    "token",
  );
  copy.cssPropertiesDeclared = inherit(
    copy.cssPropertiesDeclared,
    base.cssPropertiesDeclared,
    (item) => namedKey(item.name),
    "property",
  );
  copy.functions = inherit(
    copy.functions,
    base.functions,
    (item) => namedKey(item.name),
    "function",
  );
  copy.animations = inherit(
    copy.animations,
    base.animations,
    (item) => namedKey(item.name),
    "keyframes",
  );
  copy.layers = inherit(copy.layers, base.layers, (item) => namedKey(item.name, true), "layer");
}

/** Inherits descriptions for scopes and matching condition types. */
function inheritConditionDescriptions(
  copy: CssDocEntry,
  base: CssDocEntry,
  inherit: Inherit,
): void {
  copy.scopes = inherit(copy.scopes, base.scopes, (item) => scopeKey(item.prelude), "scope");
  copy.conditions = copy.conditions.map((item) => {
    const local = copy.conditions.filter((value) => value.type === item.type);
    const inherited = base.conditions.filter((value) => value.type === item.type);
    const key = (value: typeof item) => {
      const prelude = value.containerName ? `${value.containerName} ${value.query}` : value.query;
      return value.type === "supports" ? supportsKey(prelude) : queryKey(prelude, value.type);
    };
    const index = local.indexOf(item);
    return inherit(local, inherited, key, item.type, item.type)[index];
  });
}
