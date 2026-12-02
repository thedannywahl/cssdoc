import type { CssDocConfiguration } from "./configuration.ts";
import type { CssDocEntry } from "./model.ts";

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

/** Copies one inherited single-value field only when the local field is absent. */
function inheritSingleField(
  copy: CssDocEntry,
  inherited: CssDocEntry,
  field: "summary" | "remarks" | "usage" | "accessibility" | "deprecated" | "structureDescription",
  configuration: CssDocConfiguration,
): void {
  if (copy[field] !== undefined) return;
  if (configuration.inheritancePolicy(field, false) === "local-only") return;
  copy[field] = inherited[field];
  if (copy[field] === undefined) return;
  const source = inherited.inheritedFields?.[field] ?? {
    name: inherited.name,
    ...(inherited.source?.file ? { file: inherited.source.file } : {}),
  };
  copy.inheritedFields = { ...copy.inheritedFields, [field]: source };
  copy.inheritedFrom = {
    name: inherited.name,
    ...(inherited.source?.file ? { file: inherited.source.file } : {}),
  };
}

/** Pairs each example with its original index and visibility. */
const examplesFor = (entry: CssDocEntry, origin: "local" | "inherited") =>
  entry.examples.map((text, index) => ({
    text,
    index,
    origin,
    labels: entry.exampleLabels?.[index],
    private: entry.privateExamples?.includes(index) ?? false,
  }));

/** Merges examples together with the metadata keyed by their original indexes. */
function inheritExamples(
  copy: CssDocEntry,
  inherited: CssDocEntry,
  configuration: CssDocConfiguration,
): { local: Map<number, number>; inherited: Map<number, number> } {
  const items = mergeInheritedArray(
    examplesFor(copy, "local"),
    examplesFor(inherited, "inherited"),
    configuration.inheritancePolicy("examples", true),
  );
  const indices = { local: new Map<number, number>(), inherited: new Map<number, number>() };
  const labels: Record<number, readonly string[]> = {};
  const privateExamples: number[] = [];
  copy.examples = items.map((item, index) => {
    indices[item.origin].set(item.index, index);
    if (item.labels) labels[index] = item.labels;
    if (item.private) privateExamples.push(index);
    return item.text;
  });
  copy.exampleLabels = Object.keys(labels).length > 0 ? labels : undefined;
  copy.privateExamples = privateExamples.length > 0 ? privateExamples : undefined;
  return indices;
}

/** Reindexes example prose, dropping bodies whose examples weren't inherited. */
function reindexExampleProse(
  bodies: NonNullable<CssDocEntry["prose"]>,
  indices: ReadonlyMap<number, number>,
): NonNullable<CssDocEntry["prose"]> {
  return bodies.flatMap((body) => {
    if (body.exampleIndex === undefined) return [body];
    const exampleIndex = indices.get(body.exampleIndex);
    return exampleIndex === undefined ? [] : [{ ...body, exampleIndex }];
  });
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
  indices: { local: ReadonlyMap<number, number>; inherited: ReadonlyMap<number, number> },
  configuration: CssDocConfiguration,
): void {
  if (!entry.prose && !inherited.prose) return;
  const local = reindexExampleProse(entry.prose ?? [], indices.local);
  const inheritedBodies = reindexExampleProse(inherited.prose ?? [], indices.inherited)
    .filter((body) => shouldInheritProse(body, entry, configuration))
    .map((body) => {
      const inheritedBody = { ...body };
      if (inheritedBody.field === "remarks" && entry.remarks !== undefined) {
        delete inheritedBody.field;
      }
      inheritedBody.inheritedFrom ??= {
        name: inherited.name,
        ...(inherited.source?.file ? { file: inherited.source.file } : {}),
      };
      return inheritedBody;
    });
  const prose = mergeRemarkProse(local, inheritedBodies, configuration);
  reconcileInheritedRemarks(copy, entry, inheritedBodies, prose);
  for (const body of inheritedBodies) {
    if (
      body.private &&
      body.field &&
      body.remarkKind === undefined &&
      copy[body.field] !== undefined &&
      !prose.includes(body)
    ) {
      prose.push(body);
    }
  }
  copy.prose = prose;
}

/**
 * Apply inherited documentation without changing the child's CSS-derived surface.
 *
 * @param entry - The child's local model.
 * @param inherited - The resolved base model.
 * @param configuration - Documentation inheritance policies.
 * @returns A new entry containing the selected inherited documentation.
 */
export function mergeInheritedEntry(
  entry: CssDocEntry,
  inherited: CssDocEntry,
  configuration: CssDocConfiguration,
): CssDocEntry {
  const copy: CssDocEntry = { ...entry };
  for (const field of [
    "summary",
    "remarks",
    "usage",
    "accessibility",
    "deprecated",
    "structureDescription",
  ] as const) {
    inheritSingleField(copy, inherited, field, configuration);
  }
  for (const field of ["compat", "see", "tokenProse"] as const) {
    const policy = configuration.inheritancePolicy(field, true);
    copy[field] = mergeInheritedArray(copy[field] ?? [], inherited[field] ?? [], policy);
  }
  const exampleIndices = inheritExamples(copy, inherited, configuration);
  copy.related = mergeInheritedArray(
    copy.related,
    inherited.related,
    configuration.inheritancePolicy("related", true),
  );
  inheritProse(copy, entry, inherited, exampleIndices, configuration);
  return copy;
}
