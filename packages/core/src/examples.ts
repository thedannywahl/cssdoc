import type { CssDocEntry } from "./model.ts";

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

/**
 * Remove currently modeled private content from an entry for public serialization.
 *
 * @param entry - A parsed record, including internal authoring content.
 * @returns A non-mutating projection without private examples, prose, remarks, or to-dos.
 */
export function projectPublicEntry(entry: CssDocEntry): CssDocEntry {
  const projected = projectPublicExamples(entry);
  const privateFields = new Set([
    ...(entry.privateFields ?? []),
    ...(entry.prose?.flatMap((body) => (body.private && body.field ? [body.field] : [])) ?? []),
  ]);
  if (
    projected.privateRemarks === undefined &&
    projected.todos.length === 0 &&
    privateFields.size === 0 &&
    !projected.annotations.some((item) => item.private) &&
    !projected.refs.some((item) => typeof item === "object" && item.private) &&
    ![projected.compat, projected.see, projected.tokenProse, projected.related].some((items) =>
      items.some((item) => item.private),
    )
  ) {
    return projected;
  }
  const { privateRemarks: _privateRemarks, privateFields: _privateFields, ...rest } = projected;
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
    compat: projected.compat.filter((item) => !item.private),
    see: projected.see.filter((item) => !item.private),
    tokenProse: projected.tokenProse.filter((item) => !item.private),
    related: projected.related.filter((item) => !item.private),
  };
  for (const field of privateFields) delete result[field];
  return result;
}

/** Removes provenance for fields omitted from the public entry. */
function publicFieldOrigins(entry: CssDocEntry, privateFields: ReadonlySet<string>) {
  const inheritedFields = Object.fromEntries(
    Object.entries(entry.inheritedFields ?? {}).filter(([field]) => !privateFields.has(field)),
  );
  return Object.keys(inheritedFields).length > 0 ? inheritedFields : undefined;
}
