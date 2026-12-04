import type { CssDocConfiguration } from "./configuration.ts";
import type { CssDocEntry } from "./model.ts";
import { parseReference } from "./reference.ts";
import { inheritSurfaceDescriptions, isSurfaceProse } from "./surface-inheritance.ts";

/** Identifies the original author, anchored to a provider when crossing a provider boundary. */
function inheritedOrigin(
  inherited: CssDocEntry,
  origin: CssDocEntry["inheritedFrom"] | undefined,
  providerId: string | undefined,
): NonNullable<CssDocEntry["inheritedFrom"]> {
  if (providerId !== undefined && origin?.providerId !== undefined) {
    throw new Error(
      `Cannot rebase inherited provider provenance from "${origin.providerId}" through "${providerId}".`,
    );
  }
  return {
    ...(origin ?? {
      name: inherited.name,
      ...(inherited.source?.file ? { file: inherited.source.file } : {}),
    }),
    ...(providerId === undefined ? {} : { providerId }),
  };
}

/** Merges repeatable model collections according to an inheritance policy. */
function mergeInheritedArray<T>(
  local: readonly T[],
  inherited: readonly T[],
  policy: "fill" | "append" | "prepend" | "local-if-present" | "local-only",
): T[] {
  if (policy === "local-only") return [...local];
  if (policy === "local-if-present") return local.length > 0 ? [...local] : [...inherited];
  if (policy === "prepend") return [...local, ...inherited];
  if (policy === "append") return [...inherited, ...local];
  return local.length > 0 ? [...local] : [...inherited];
}

/** Keeps authored private fields private through later inheritance. */
function inheritedFieldPrivate(
  inherited: CssDocEntry,
  field: NonNullable<CssDocEntry["privateFields"]>[number],
): boolean {
  return (
    inherited.privateFields?.includes(field) ||
    (inherited.visibility === "internal" && !inherited.inheritedFields?.[field])
  );
}

/** Retains privacy for an inherited single-value field. */
function retainFieldPrivacy(
  copy: CssDocEntry,
  inherited: CssDocEntry,
  field: NonNullable<CssDocEntry["privateFields"]>[number],
): void {
  if (inheritedFieldPrivate(inherited, field)) {
    copy.privateFields = [...(copy.privateFields ?? []), field];
  }
}

/** Copies one inherited single-value field only when the local field is absent. */
function inheritSingleField(
  copy: CssDocEntry,
  inherited: CssDocEntry,
  field: NonNullable<CssDocEntry["privateFields"]>[number],
  configuration: CssDocConfiguration,
  providerId: string | undefined,
): void {
  if (copy[field] !== undefined) return;
  if (configuration.inheritancePolicy(field, false) === "local-only") return;
  copy[field] = inherited[field];
  if (copy[field] === undefined) return;
  const parentSource = inheritedOrigin(inherited, undefined, providerId);
  const source = inheritedOrigin(inherited, inherited.inheritedFields?.[field], providerId);
  copy.inheritedFields = { ...copy.inheritedFields, [field]: source };
  retainFieldPrivacy(copy, inherited, field);
  copy.inheritedFrom = parentSource;
}

/** Retains an item's first origin and the privacy of its authored source. */
function inheritedItem<
  T extends {
    private?: boolean;
    inheritedFrom?: NonNullable<CssDocEntry["inheritedFrom"]>;
  },
>(item: T, entry: CssDocEntry, providerId: string | undefined): T {
  return {
    ...item,
    inheritedFrom: inheritedOrigin(entry, item.inheritedFrom, providerId),
    ...(entry.visibility === "internal" && !item.inheritedFrom ? { private: true } : {}),
  };
}

/** Merges examples while retaining their original author and privacy. */
function inheritExamples(
  copy: CssDocEntry,
  inherited: CssDocEntry,
  configuration: CssDocConfiguration,
  providerId: string | undefined,
): void {
  const examples = inherited.examples.map((example) => ({
    ...inheritedItem(example, inherited, providerId),
    ...(example.prose
      ? {
          prose: {
            ...example.prose,
            inheritedFrom: inheritedOrigin(inherited, example.prose.inheritedFrom, providerId),
            ...(inherited.visibility === "internal" && !example.inheritedFrom
              ? { private: true }
              : {}),
          },
        }
      : {}),
  }));
  copy.examples = mergeInheritedArray(
    copy.examples,
    examples,
    configuration.inheritancePolicy("examples", true),
  );
}

/** Identifies remark bodies with an independently configurable kind. */
function isNamedRemark(body: NonNullable<CssDocEntry["prose"]>[number]): boolean {
  return body.tag === "remarks" && body.remarkKind !== undefined;
}

/** Groups named remark occurrences in source order. */
function remarksByKind(
  bodies: NonNullable<CssDocEntry["prose"]>,
): Map<string, Array<NonNullable<CssDocEntry["prose"]>[number]>> {
  const groups = new Map<string, Array<NonNullable<CssDocEntry["prose"]>[number]>>();
  for (const body of bodies) {
    if (!isNamedRemark(body)) continue;
    const kind = body.remarkKind!;
    const group = groups.get(kind) ?? [];
    group.push(body);
    groups.set(kind, group);
  }
  return groups;
}

/** Merges named remarks independently of the general prose policy. */
function mergeRemarkProse(
  local: NonNullable<CssDocEntry["prose"]>,
  inherited: NonNullable<CssDocEntry["prose"]>,
  configuration: CssDocConfiguration,
): Array<NonNullable<CssDocEntry["prose"]>[number]> {
  const localKinds = remarksByKind(local);
  const inheritedKinds = remarksByKind(inherited);
  const ordinary = mergeInheritedArray(
    local.filter((body) => !isNamedRemark(body)),
    inherited.filter((body) => !isNamedRemark(body)),
    configuration.inheritancePolicy("prose", true),
  );
  const remaining = new Set(ordinary);
  const kinds = new Set<string>();
  const result: Array<NonNullable<CssDocEntry["prose"]>[number]> = [];
  const order = mergeInheritedArray(
    local,
    inherited,
    configuration.inheritancePolicy("prose", true),
  );
  for (const body of [...order, ...local, ...inherited]) {
    if (!isNamedRemark(body)) {
      if (remaining.delete(body)) result.push(body);
      continue;
    }
    const kind = body.remarkKind!;
    if (kinds.has(kind)) continue;
    kinds.add(kind);
    result.push(
      ...mergeInheritedArray(
        localKinds.get(kind) ?? [],
        inheritedKinds.get(kind) ?? [],
        configuration.inheritancePolicy("prose", true, kind),
      ),
    );
  }
  return result;
}

/** Retains inherited field prose only when its field may be inherited. */
function shouldInheritProse(
  body: NonNullable<CssDocEntry["prose"]>[number],
  entry: CssDocEntry,
  configuration: CssDocConfiguration,
): boolean {
  return (
    isNamedRemark(body) ||
    !body.field ||
    (entry[body.field] === undefined &&
      configuration.inheritancePolicy(body.field, false) !== "local-only")
  );
}

/** Keeps the inherited legacy remarks field aligned with the selected remark bodies. */
function reconcileInheritedRemarks(
  copy: CssDocEntry,
  entry: CssDocEntry,
  inherited: NonNullable<CssDocEntry["prose"]>,
  selected: NonNullable<CssDocEntry["prose"]>,
): void {
  if (
    entry.remarks === undefined &&
    inherited.some((body) => body.field === "remarks") &&
    !selected.some((body) => body.field === "remarks")
  ) {
    delete copy.remarks;
    if (copy.inheritedFields) {
      const { remarks: _remarks, ...remaining } = copy.inheritedFields;
      copy.inheritedFields = Object.keys(remaining).length > 0 ? remaining : undefined;
    }
  }
}

/** Merges prose while preserving privacy and the selected example identities. */
function inheritProse(
  copy: CssDocEntry,
  entry: CssDocEntry,
  inherited: CssDocEntry,
  configuration: CssDocConfiguration,
  providerId: string | undefined,
  surfaceBodies: ReadonlySet<NonNullable<CssDocEntry["prose"]>[number]>,
): void {
  if (!entry.prose && !inherited.prose) return;
  const local = entry.prose ?? [];
  const inheritedBodies = (inherited.prose ?? [])
    .filter(
      (body) =>
        (!isSurfaceProse(body) || surfaceBodies.has(body)) &&
        shouldInheritProse(body, entry, configuration),
    )
    .map((body) => {
      const inheritedBody = { ...body };
      if (inherited.visibility === "internal" && !body.inheritedFrom) {
        inheritedBody.private = true;
      }
      if (inheritedBody.field === "remarks" && entry.remarks !== undefined) {
        delete inheritedBody.field;
      }
      inheritedBody.inheritedFrom = inheritedOrigin(
        inherited,
        inheritedBody.inheritedFrom,
        providerId,
      );
      return inheritedBody;
    });
  const prose = mergeRemarkProse(local, inheritedBodies, configuration);
  reconcileInheritedRemarks(copy, entry, inheritedBodies, prose);
  retainRequiredBodies(prose, inheritedBodies, copy);
  copy.prose = prose;
}

/** Retains inherited surface and private field bodies needed for projection. */
function retainRequiredBodies(
  prose: Array<NonNullable<CssDocEntry["prose"]>[number]>,
  inheritedBodies: NonNullable<CssDocEntry["prose"]>,
  copy: CssDocEntry,
): void {
  for (const body of inheritedBodies) {
    if (isSurfaceProse(body) && !prose.includes(body)) {
      prose.push(body);
      continue;
    }
    if (isRequiredPrivateProse(body, copy) && !prose.includes(body)) {
      prose.push(body);
    }
  }
}

/** Checks whether private prose still owns a populated inherited field. */
function isRequiredPrivateProse(
  body: NonNullable<CssDocEntry["prose"]>[number],
  entry: CssDocEntry,
): boolean {
  return Boolean(
    body.private && body.field && body.remarkKind === undefined && entry[body.field] !== undefined,
  );
}

/**
 * Apply inherited documentation without changing the child's CSS-derived surface.
 *
 * @param entry - The child's local model.
 * @param inherited - The resolved base model.
 * @param configuration - Documentation inheritance policies.
 * @param providerId - Consumer-side provider ID when the base belongs to a provider.
 * @returns A new entry containing the selected inherited documentation.
 * @throws If nested provider provenance cannot be mapped into the consumer's scope.
 */
export function mergeInheritedEntry(
  entry: CssDocEntry,
  inherited: CssDocEntry,
  configuration: CssDocConfiguration,
  providerId?: string,
): CssDocEntry {
  const copy: CssDocEntry = { ...entry };
  for (const field of ["summary", "remarks", "deprecated", "structureDescription"] as const) {
    inheritSingleField(copy, inherited, field, configuration, providerId);
  }
  if (entry.deprecated === undefined && copy.deprecated !== undefined) {
    copy.deprecatedReplacement = inherited.deprecatedReplacement;
  }
  copy.tokenProse = mergeInheritedArray(
    copy.tokenProse,
    inherited.tokenProse.map((item) => inheritedItem(item, inherited, providerId)),
    configuration.inheritancePolicy("tokenProse", true),
  );
  inheritExamples(copy, inherited, configuration, providerId);
  copy.related = mergeInheritedArray(
    copy.related,
    inherited.related.map((item) => inheritedItem(item, inherited, providerId)),
    configuration.inheritancePolicy("related", true),
  );
  const surfaceBodies = inheritSurfaceDescriptions(copy, inherited, providerId, inheritedOrigin);
  inheritProse(copy, entry, inherited, configuration, providerId, surfaceBodies);
  return copy;
}

/** Resolves transitive record documentation inheritance without manufacturing CSS surfaces. */
export function resolveDocumentationInheritance(
  entries: readonly CssDocEntry[],
  configuration: CssDocConfiguration,
): CssDocEntry[] {
  const entriesByName = new Map<string, CssDocEntry[]>();
  for (const entry of entries) {
    const matches = entriesByName.get(entry.name) ?? [];
    matches.push(entry);
    entriesByName.set(entry.name, matches);
  }
  const resolved = new Map<CssDocEntry, CssDocEntry>();
  const resolving = new Set<CssDocEntry>();

  const resolve = (entry: CssDocEntry): CssDocEntry => {
    const cached = resolved.get(entry);
    if (cached) return cached;
    if (resolving.has(entry)) return { ...entry, inheritance: { status: "cycle" } };
    if (!entry.extends?.trim()) {
      resolved.set(entry, entry);
      return entry;
    }
    resolving.add(entry);
    const inherited = inheritanceBase(entry, entriesByName, resolve);
    resolving.delete(entry);
    const copy =
      inherited.status === "resolved"
        ? {
            ...mergeInheritedEntry(entry, inherited.entry, configuration),
            inheritance: { status: "resolved" as const },
          }
        : { ...entry, inheritance: { status: inherited.status } };
    resolved.set(entry, copy);
    return copy;
  };

  return entries.map((entry) => resolve(entry));
}

/** Resolves an unambiguous inheritance source. */
function inheritanceBase(
  entry: CssDocEntry,
  entriesByName: ReadonlyMap<string, CssDocEntry[]>,
  resolve: (entry: CssDocEntry) => CssDocEntry,
):
  | { status: "resolved"; entry: CssDocEntry }
  | { status: "missing" | "ambiguous" | "cycle" | "unavailable" } {
  const source = entry.extends?.trim();
  if (!source) return { status: "unavailable" };
  const parsed = parseReference(source);
  if (!parsed.ok || parsed.reference.member || parsed.reference.scope.kind !== "workspace") {
    return { status: "unavailable" };
  }
  const { reference } = parsed;
  const bases = (entriesByName.get(reference.name) ?? []).filter(
    (base) => !reference.kind || base.kind === reference.kind,
  );
  if (bases.length === 0) return { status: "missing" };
  if (bases.length > 1) return { status: "ambiguous" };
  const base = resolve(bases[0]);
  const status = base.inheritance?.status;
  return status && status !== "resolved" ? { status } : { status: "resolved", entry: base };
}
