import type { CssDocEntry, CssPart, CssSelectorContext } from "./model.ts";
import { headerSubject, partPseudoBodyKey, partPseudoKey } from "./part-pseudo-identity.ts";
import { partStateBodyKey, partStateKey } from "./part-state-identity.ts";
import { classSelector, selectorKey, type SelectorKey } from "./selector-identity.ts";

/** Removes private occurrences and declarations that no public occurrence uses. */
function publicCustomBlocks(entry: CssDocEntry): CssDocEntry {
  const data = entry.customBlockData;
  if (!data) return entry;
  const occurrences = data.occurrences.filter((occurrence) => !occurrence.private);
  const used = new Set(
    occurrences.flatMap((occurrence) =>
      occurrence.state === "untyped"
        ? []
        : [`${occurrence.declaration.identity}@${occurrence.declaration.revision}`],
    ),
  );
  const declarations = data.declarations.filter((declaration) =>
    used.has(`${declaration.identity}@${declaration.revision}`),
  );
  const legacy = new Map<string, string[]>();
  for (const occurrence of occurrences) {
    const items = legacy.get(occurrence.tagName) ?? [];
    items.push(occurrence.rawText);
    legacy.set(occurrence.tagName, items);
  }
  const { customBlockData: _customBlockData, customBlocks: _customBlocks, ...rest } = entry;
  return {
    ...rest,
    ...(legacy.size > 0 ? { customBlocks: Object.fromEntries(legacy) } : {}),
    ...(occurrences.length > 0 ? { customBlockData: { occurrences, declarations } } : {}),
  };
}

/** Label selection for examples, including whether to keep unlabeled examples. */
export interface ExampleFilter {
  /** An example matches if it has any of these labels. */
  labels: readonly string[];
  /** Keep examples without labels. Defaults to true. */
  includeUnlabeled?: boolean;
}

/** Tests privacy on both the example and its source prose. */
function isPrivateExample(example: CssDocEntry["examples"][number]): boolean {
  return Boolean(example.private || example.prose?.private);
}

/**
 * Select example bodies without modifying the record or its label metadata.
 *
 * A labeled example matches when any of its labels is in the filter. Unlabeled examples are kept
 * unless `includeUnlabeled` is `false`. Private examples are always excluded.
 *
 * @param entry - A record's examples.
 * @param filter - Labels to include and whether to retain unlabeled examples.
 * @returns The selected example bodies in their original order.
 */
export function selectExamples(
  entry: Pick<CssDocEntry, "examples">,
  filter?: ExampleFilter | null,
): readonly string[] {
  return selectExampleIndices(entry, filter).map((index) => entry.examples[index].text);
}

/**
 * Select original example indices, retaining their relationship to source metadata.
 *
 * @param entry - A record's examples.
 * @param filter - Labels to include and whether to retain unlabeled examples.
 * @param includePrivate - Include private examples for explicitly requested internal output.
 * @returns Selected indices in source order.
 */
export function selectExampleIndices(
  entry: Pick<CssDocEntry, "examples">,
  filter?: ExampleFilter | null,
  includePrivate = false,
): number[] {
  const allowed = new Set(filter?.labels);
  return entry.examples.flatMap((example, index) => {
    if (!includePrivate && isPrivateExample(example)) return [];
    if (!filter) return [index];
    const { labels } = example;
    const matches = labels?.length
      ? labels.some((label) => allowed.has(label))
      : (filter.includeUnlabeled ?? true);
    return matches ? [index] : [];
  });
}

/**
 * Remove private examples and prose for public serialization.
 *
 * @param entry - A parsed record, including any private examples.
 * @returns A public projection without private example content or metadata.
 */
export function projectPublicExamples(entry: CssDocEntry): CssDocEntry {
  if (!entry.examples.some(isPrivateExample) && !entry.prose?.some((body) => body.private)) {
    return entry;
  }
  const examples = entry.examples.filter((example) => !isPrivateExample(example));
  const prose = entry.prose?.filter((body) => !body.private);
  const { prose: _prose, ...rest } = entry;
  return {
    ...rest,
    examples,
    ...(prose?.length ? { prose } : {}),
  };
}

/** Removes composed properties unless all origins are known to be public. */
function publicCompositionProperties(
  entry: CssDocEntry,
  isPublic?: (origin: CssSelectorContext["target"]) => boolean,
): CssDocEntry {
  const properties = entry.cssPropertiesDeclared.filter(
    (property) =>
      !property.composedFrom ||
      (property.composedFrom.length > 0 &&
        property.composedFrom.every((origin) => isPublic?.(origin) === true)),
  );
  return properties.length === entry.cssPropertiesDeclared.length
    ? entry
    : { ...entry, cssPropertiesDeclared: properties };
}

/** Removes contexts until their targets can be checked by the project projector. */
function withoutSelectorContexts(entry: CssDocEntry): CssDocEntry {
  if (!entry.selectorContexts) return entry;
  const { selectorContexts: _selectorContexts, ...copy } = entry;
  return copy;
}

/**
 * Remove currently modeled private content from an entry for public serialization.
 *
 * @param entry - A parsed record, including internal authoring content.
 * @param options - Resolves each composition origin's visibility; absent evidence is private.
 * @returns A non-mutating projection without private examples, prose, remarks, or to-dos.
 */
export function projectPublicEntry(
  entry: CssDocEntry,
  options: { isCompositionPublic?: (origin: CssSelectorContext["target"]) => boolean } = {},
): CssDocEntry {
  const safe = publicCompositionProperties(
    withoutSelectorContexts(entry),
    options.isCompositionPublic,
  );
  const projected = publicCustomBlocks(
    publicSurfaceDescriptions(projectPublicExamples(safe), safe),
  );
  const privateFields = new Set([
    ...(entry.privateFields ?? []),
    ...(entry.prose?.flatMap((body) => (body.private && body.field ? [body.field] : [])) ?? []),
  ]);
  if (
    projected.todos.length === 0 &&
    privateFields.size === 0 &&
    !projected.annotations.some((item) => item.private) &&
    !projected.refs.some((item) => typeof item === "object" && item.private) &&
    ![projected.tokenProse, projected.related].some((items) => items.some((item) => item.private))
  ) {
    return projected;
  }
  const { privateFields: _privateFields, ...rest } = projected;
  const result = {
    ...rest,
    inheritedFields: publicFieldOrigins(projected, privateFields),
    todos: [],
    annotations: projected.annotations.filter((item) => !item.private),
    refs: projected.refs.map((item) =>
      typeof item === "object" && item.private
        ? { ref: item.ref, ...(item.attachment ? { attachment: item.attachment } : {}) }
        : item,
    ),
    tokenProse: projected.tokenProse.filter((item) => !item.private),
    related: projected.related.filter((item) => !item.private),
  };
  for (const field of privateFields) delete result[field];
  if (privateFields.has("deprecated")) delete result.deprecatedReplacement;
  return result;
}

/** Removes a private inherited description and its origin from one surface. */
function described<
  T extends { description?: string; inheritedDescription?: { private?: boolean } },
>(item: T): T {
  if (!item.inheritedDescription?.private) return item;
  const copy = { ...item };
  delete copy.description;
  delete copy.inheritedDescription;
  return copy;
}

/** Removes a part surface description when its authored prose is private or ambiguous. */
function publicPartSurface<
  T extends {
    description?: string;
    inheritedDescription?: { private?: boolean };
  },
>(
  item: T,
  part: CssPart,
  original: CssDocEntry,
  tag: "pseudo" | "cssstate" | "modifier",
  key: (part: CssPart, item: T) => SelectorKey,
  bodyKey: (entry: CssDocEntry, body: NonNullable<CssDocEntry["prose"]>[number]) => SelectorKey,
): T {
  const projected = described(item);
  if (!projected.description) return projected;
  const target = key(part, item);
  const privateBody = original.prose?.some((body) => {
    if (body.tag !== tag || !body.private || body.text.trim() !== projected.description?.trim()) {
      return false;
    }
    const source = bodyKey(original, body);
    return target.status !== "valid" || source.status !== "valid" || source.key === target.key;
  });
  if (!privateBody) return projected;
  const copy = { ...projected };
  delete copy.description;
  delete copy.inheritedDescription;
  return copy;
}

/** Projects the descriptions of one part and its nested surfaces. */
function publicPart(item: CssPart, original: CssDocEntry): CssPart {
  return {
    ...described(item),
    ...(item.modifiers
      ? {
          modifiers: item.modifiers.map((modifier) =>
            publicPartSurface(
              modifier,
              item,
              original,
              "modifier",
              (_part, surface) =>
                selectorKey(surface.selector ?? classSelector(surface.name), "modifier"),
              (_entry, body) => selectorKey(headerSubject(body.header), "modifier"),
            ),
          ),
        }
      : {}),
    ...(item.pseudoElements
      ? {
          pseudoElements: item.pseudoElements.map((pseudo) =>
            publicPartSurface(pseudo, item, original, "pseudo", partPseudoKey, partPseudoBodyKey),
          ),
        }
      : {}),
    ...(item.states
      ? {
          states: item.states.map((state) =>
            publicPartSurface(state, item, original, "cssstate", partStateKey, partStateBodyKey),
          ),
        }
      : {}),
  };
}

/** Removes private inherited and part pseudo descriptions from public surface projections. */
function publicSurfaceDescriptions(entry: CssDocEntry, original: CssDocEntry): CssDocEntry {
  const surfaces = [
    ...entry.modifiers,
    ...entry.parts,
    ...entry.parts.flatMap((item) => item.modifiers ?? []),
    ...entry.parts.flatMap((item) => item.pseudoElements ?? []),
    ...entry.parts.flatMap((item) => item.states ?? []),
    ...entry.shadowParts,
    ...entry.shadowParts.flatMap((item) => item.modifiers ?? []),
    ...entry.shadowParts.flatMap((item) => item.pseudoElements ?? []),
    ...entry.shadowParts.flatMap((item) => item.states ?? []),
    ...entry.pseudoElements,
    ...entry.states,
    ...entry.slots,
    ...entry.cssPropertiesConsumed,
    ...entry.cssPropertiesDeclared,
    ...entry.functions,
    ...entry.animations,
    ...entry.layers,
    ...entry.conditions,
    ...entry.scopes,
  ];
  const privateSurface = original.prose?.some(
    (body) =>
      (body.tag === "pseudo" || body.tag === "cssstate" || body.tag === "modifier") && body.private,
  );
  if (!privateSurface && !surfaces.some((item) => item.inheritedDescription?.private)) return entry;
  return {
    ...entry,
    modifiers: entry.modifiers.map(described),
    parts: entry.parts.map((part) => publicPart(part, original)),
    shadowParts: entry.shadowParts.map((part) => publicPart(part, original)),
    pseudoElements: entry.pseudoElements.map(described),
    states: entry.states.map(described),
    slots: entry.slots.map(described),
    cssPropertiesConsumed: entry.cssPropertiesConsumed.map(described),
    cssPropertiesDeclared: entry.cssPropertiesDeclared.map(described),
    functions: entry.functions.map(described),
    animations: entry.animations.map(described),
    layers: entry.layers.map(described),
    conditions: entry.conditions.map(described),
    scopes: entry.scopes.map(described),
  };
}

/** Removes inherited surface provenance whose author cannot be established as public. */
export function redactSurfaceOrigins(
  entry: CssDocEntry,
  isPublic: (origin: NonNullable<CssDocEntry["inheritedFrom"]>) => boolean,
): CssDocEntry {
  const surface = <T extends { inheritedDescription?: CssDocEntry["inheritedFrom"] }>(
    item: T,
  ): T => {
    if (!item.inheritedDescription || isPublic(item.inheritedDescription)) return item;
    const copy = { ...item };
    delete copy.inheritedDescription;
    return copy;
  };
  const part = (item: CssDocEntry["parts"][number]) => ({
    ...surface(item),
    ...(item.modifiers ? { modifiers: item.modifiers.map(surface) } : {}),
    ...(item.pseudoElements ? { pseudoElements: item.pseudoElements.map(surface) } : {}),
    ...(item.states ? { states: item.states.map(surface) } : {}),
  });
  const prose = entry.prose?.map((body) => {
    if (!body.inheritedFrom || isPublic(body.inheritedFrom)) return body;
    const copy = { ...body };
    delete copy.inheritedFrom;
    return copy;
  });
  return {
    ...entry,
    ...(prose ? { prose } : {}),
    modifiers: entry.modifiers.map(surface),
    parts: entry.parts.map(part),
    shadowParts: entry.shadowParts.map(part),
    pseudoElements: entry.pseudoElements.map(surface),
    states: entry.states.map(surface),
    slots: entry.slots.map(surface),
    cssPropertiesConsumed: entry.cssPropertiesConsumed.map(surface),
    cssPropertiesDeclared: entry.cssPropertiesDeclared.map(surface),
    functions: entry.functions.map(surface),
    animations: entry.animations.map(surface),
    layers: entry.layers.map(surface),
    conditions: entry.conditions.map(surface),
    scopes: entry.scopes.map(surface),
  };
}

/** Removes provenance for fields omitted from the public entry. */
function publicFieldOrigins(entry: CssDocEntry, privateFields: ReadonlySet<string>) {
  const inheritedFields = Object.fromEntries(
    Object.entries(entry.inheritedFields ?? {}).filter(([field]) => !privateFields.has(field)),
  );
  return Object.keys(inheritedFields).length > 0 ? inheritedFields : undefined;
}
