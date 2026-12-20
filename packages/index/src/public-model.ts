import {
  assertCustomBlockContracts,
  projectPublicEntry,
  selectExampleIndices,
  type CssDocEntry,
  type CssDocConfiguration,
  type DocCommentProse,
  type CssModifier,
  type CssPart,
  type StructureNode,
  type StructureVariant,
} from "@cssdoc/core";

import { matchingProseBodies } from "./prose-origin.ts";
import { projectResolvedProse } from "./prose-projection.ts";
import {
  assertKnownCustomBlockInlineTags,
  hasPrivateOrAmbiguousCustomBlockHeader,
} from "./public-custom-blocks.ts";
import { compositionOriginIsPublic, projectPublicRelationships } from "./public-relationships.ts";
import type { ReferenceLookup } from "./reference.ts";

/** Source context for a prose field being projected. */
export interface PublicProseContext {
  /** Original, unprojected record. */
  entry: CssDocEntry;
  /** Field path within the record. */
  path: string;
  /** Source record for inherited prose, when applicable. */
  inheritedFrom?: string;
  /** Source file for inherited prose, when available. */
  inheritedFromFile?: string;
  /** Provider containing inherited prose, when applicable. */
  inheritedFromProvider?: string;
}

/** A resolved authoring project suitable for public output. */
export interface ResolvedProject extends ReferenceLookup {
  /** Errors encountered while loading source or provider files. */
  messages: readonly string[];
  /** Configuration used to parse the project's source files. */
  configuration?: CssDocConfiguration;
  /** Select the lookup belonging to each prose body's author. */
  lookupFor: (context: PublicProseContext) => ReferenceLookup;
}

/**
 * Collect a project's records without silently publishing an incomplete project.
 *
 * @param project - Resolved project returned by the project loader.
 * @returns Authoring entries, which still require public projection.
 */
export function entriesForProject(project: ResolvedProject): CssDocEntry[] {
  if (project.messages.length > 0) {
    throw new Error(`Cannot build incomplete cssdoc project:\n${project.messages.join("\n")}`);
  }
  if (
    !project.workspace.complete ||
    [...(project.providers?.values() ?? [])].some((scope) => !scope.complete)
  ) {
    throw new Error("Cannot build incomplete cssdoc project: a reference scope is incomplete.");
  }
  return project.workspace.sources.flatMap((source) => source.index.entries);
}

/** Options for projecting a public model. */
export interface PublicModelOptions {
  /** Resolve each field in the lookup belonging to its original source. */
  lookupFor: (context: PublicProseContext) => ReferenceLookup;
  /** Override the lookup used for inline prose links. */
  proseLookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Configuration used to recognize inline tags. */
  configuration?: CssDocConfiguration;
  /** Retain internal records, while still removing their private content. */
  includeInternal?: boolean;
  /**
   * Encode a literal private-link label for a specific renderer. Omit to retain plain model text.
   */
  literalText?: (text: string, mode: "plain" | "markdown", path: string) => string;
}

/** Reject differing projections when duplicated text has multiple possible prose modes.
 * Choosing one mode arbitrarily could interpret a literal label as a link and expose a private
 * identity. Only identical projected text is safe when the original body cannot be selected. */
function consistentProjection(results: string[], entry: CssDocEntry, path: string): string {
  if (results.some((result) => result !== results[0])) {
    throw new Error(`Cannot establish prose mode in ${entry.name} at ${path}`);
  }
  return results[0];
}

/** Creates a source-aware projector for prose fields on one original record. */
function proseProjector(original: CssDocEntry, options: PublicModelOptions) {
  return (
    text: unknown,
    path: string,
    explicitMode?: "plain" | "markdown",
    sourcePath = path,
    origin?: CssDocEntry["inheritedFrom"] | null,
  ): string | undefined => {
    if (text === undefined) return undefined;
    const projectedText =
      typeof text === "string"
        ? text
        : typeof text === "number" || typeof text === "boolean"
          ? String(text)
          : (JSON.stringify(text) ?? "");
    const bodies = matchingProseBodies(original, projectedText, origin);
    const fieldBodies = bodies.filter((body) => body.field === sourcePath);
    const matchingBodies = fieldBodies.length > 0 ? fieldBodies : bodies;
    const modes = explicitMode
      ? [explicitMode]
      : [...new Set(matchingBodies.map((body) => body.mode))];
    if (modes.length === 0) modes.push("markdown");
    const results = modes.map(
      (mode) =>
        projectStructured(
          projectedText,
          mode,
          sourcePath,
          path,
          origin ?? undefined,
          original,
          options,
        ).text,
    );
    return consistentProjection(results, original, path);
  };
}

/** Projects structured prose using the original author's lookup and output encoding. */
function projectStructured(
  text: string,
  mode: "plain" | "markdown",
  sourcePath: string,
  path: string,
  origin: CssDocEntry["inheritedFrom"],
  entry: CssDocEntry,
  options: PublicModelOptions,
) {
  const lookup = (options.proseLookupFor ?? options.lookupFor)({
    entry,
    path: sourcePath,
    inheritedFrom: origin?.name,
    inheritedFromFile: origin?.file,
    ...(origin?.providerId ? { inheritedFromProvider: origin.providerId } : {}),
  });
  const { literalText } = options;
  return projectResolvedProse(text, mode, lookup, {
    providerId: origin?.providerId,
    configuration: options.configuration,
    literalText: literalText ? (label) => literalText(label, mode, path) : undefined,
  });
}

/** Projects the description and inheritance origin of a model surface. */
type DescribedProjector = <
  T extends { description?: string; inheritedDescription?: CssDocEntry["inheritedFrom"] },
>(
  item: T,
  path: string,
  surface?: boolean,
) => T;

/** Builds recursive projectors for prose-bearing member and structure model objects. */
function memberProjectors(project: ReturnType<typeof proseProjector>) {
  const described: DescribedProjector = (item, path, surface = false) => ({
    ...item,
    description: project(
      item.description,
      `${path}.description`,
      undefined,
      `${path}.description`,
      item.inheritedDescription ?? (surface ? null : undefined),
    ),
  });
  const modifier = (item: CssModifier, path: string): CssModifier => ({
    ...described(item, path, true),
    ...(item.deprecated
      ? {
          deprecated: {
            ...item.deprecated,
            note: project(item.deprecated.note, `${path}.deprecated.note`),
          },
        }
      : {}),
    ...(item.alias
      ? { alias: { ...item.alias, note: project(item.alias.note, `${path}.alias.note`) } }
      : {}),
    ...(item.affects
      ? { affects: item.affects.map((affect, i) => described(affect, `${path}.affects[${i}]`)) }
      : {}),
  });
  const part = (item: CssPart, path: string): CssPart => ({
    ...described(item, path, true),
    ...(item.modifiers
      ? {
          modifiers: item.modifiers.map((child, i) => modifier(child, `${path}.modifiers[${i}]`)),
        }
      : {}),
    ...(item.pseudoElements
      ? {
          pseudoElements: item.pseudoElements.map((child, i) =>
            described(child, `${path}.pseudoElements[${i}]`, true),
          ),
        }
      : {}),
    ...(item.states
      ? {
          states: item.states.map((child, i) => described(child, `${path}.states[${i}]`, true)),
        }
      : {}),
  });
  const { structure, variant } = structureProjectors(described);
  return { described, modifier, part, structure, variant };
}

/** Builds the mutually recursive structure and variant projectors. */
function structureProjectors(described: DescribedProjector) {
  function variant(item: StructureVariant, path: string): StructureVariant {
    return { ...item, nodes: item.nodes.map((node, i) => structure(node, `${path}.nodes[${i}]`)) };
  }
  function structure(item: StructureNode, path: string): StructureNode {
    return {
      ...described(item, path),
      children: item.children.map((child, i) => structure(child, `${path}.children[${i}]`)),
      ...(item.variants
        ? {
            variants: item.variants.map((child, i) => variant(child, `${path}.variants[${i}]`)),
          }
        : {}),
    };
  }
  return { structure, variant };
}

/** Projects example bodies while preserving the original example index. */
function projectExamples(
  entry: CssDocEntry,
  original: CssDocEntry,
  exampleIndices: number[],
  project: ReturnType<typeof proseProjector>,
  options: PublicModelOptions,
): CssDocEntry["examples"] {
  return entry.examples.map((example, i) => {
    const originalIndex = exampleIndices[i];
    const body = original.examples[originalIndex].prose;
    const origin = original.examples[originalIndex].inheritedFrom ?? body?.inheritedFrom;
    const sourcePath = `examples[${originalIndex}]`;
    const path = `examples[${i}]`;
    return {
      ...example,
      text: project(example.text, path, body?.mode ?? "markdown", sourcePath, origin)!,
      ...(example.prose
        ? {
            prose: {
              ...example.prose,
              header: project(
                example.prose.header,
                `${path}.prose.header`,
                "plain",
                `${sourcePath}.prose.header`,
                origin,
              )!,
              ...projectBodyText(
                example.prose,
                `${path}.prose.text`,
                `${sourcePath}.prose.text`,
                origin,
                original,
                options,
              ),
            },
          }
        : {}),
    };
  });
}

/** Projects source-preserving prose bodies and inherited provenance. */
function projectProseBodies(
  entry: CssDocEntry,
  original: CssDocEntry,
  proseIndices: number[],
  project: ReturnType<typeof proseProjector>,
  options: PublicModelOptions,
) {
  return entry.prose?.map((body, i) => ({
    ...body,
    header: project(
      body.header,
      `prose[${i}].header`,
      "plain",
      `prose[${proseIndices[i]}].header`,
      body.inheritedFrom,
    )!,
    ...projectBodyText(
      body,
      `prose[${i}].text`,
      `prose[${proseIndices[i]}].text`,
      body.inheritedFrom,
      original,
      options,
    ),
  }));
}

/** Projects a prose body and its structured links together. */
function projectBodyText(
  body: Omit<DocCommentProse, "exampleIndex">,
  path: string,
  sourcePath: string,
  origin: CssDocEntry["inheritedFrom"],
  original: CssDocEntry,
  options: PublicModelOptions,
) {
  const result = projectStructured(
    body.text,
    body.mode,
    sourcePath,
    path,
    origin,
    original,
    options,
  );
  return {
    text: result.text,
    ...(body.links !== undefined || result.links.length > 0 ? { links: result.links } : {}),
  };
}

/** Projects repeatable prose with its original index and source. */
function projectTextItems(
  items: CssDocEntry["tokenProse"],
  original: CssDocEntry["tokenProse"],
  field: "tokenProse",
  project: ReturnType<typeof proseProjector>,
): CssDocEntry["tokenProse"] {
  const indices = publicItemIndices(original);
  return items.map((item, i) => ({
    ...item,
    text: project(
      item.text,
      `${field}[${i}]`,
      undefined,
      `${field}[${indices[i]}]`,
      item.inheritedFrom,
    )!,
  }));
}

/** Projects legacy custom block strings without source-ordered occurrences. */
function projectLegacyCustomBlocks(
  blocks: NonNullable<CssDocEntry["customBlocks"]>,
  project: ReturnType<typeof proseProjector>,
  options: PublicModelOptions,
): NonNullable<CssDocEntry["customBlocks"]> {
  return Object.fromEntries(
    Object.entries(blocks).flatMap(([tag, items]) => {
      const visible = items.flatMap((text, i) => {
        if (
          hasPrivateOrAmbiguousCustomBlockHeader(
            { rawText: text, private: false },
            options.configuration,
          )
        ) {
          return [];
        }
        assertKnownCustomBlockInlineTags(text, options.configuration, true);
        return [project(text, `customBlocks.${tag}[${i}]`)!];
      });
      return visible.length > 0 ? [[tag, visible]] : [];
    }),
  );
}

/** Projects source-ordered custom blocks and keeps their legacy view in sync. */
function projectCustomBlocks(
  entry: CssDocEntry,
  original: CssDocEntry,
  project: ReturnType<typeof proseProjector>,
  options: PublicModelOptions,
): Pick<CssDocEntry, "customBlocks" | "customBlockData"> {
  if (!entry.customBlockData || !original.customBlockData) {
    if (!entry.customBlocks) return {};
    const customBlocks = projectLegacyCustomBlocks(entry.customBlocks, project, options);
    return { customBlocks: Object.keys(customBlocks).length > 0 ? customBlocks : undefined };
  }
  const occurrences = original.customBlockData.occurrences.flatMap((occurrence, i) => {
    if (hasPrivateOrAmbiguousCustomBlockHeader(occurrence, options.configuration, true)) return [];
    const path = `customBlockData.occurrences[${i}]`;
    assertKnownCustomBlockInlineTags(
      occurrence.rawText,
      options.configuration,
      options.configuration === undefined,
    );
    if (occurrence.state !== "untyped") {
      assertKnownCustomBlockInlineTags(
        occurrence.rawValue,
        options.configuration,
        options.configuration === undefined,
      );
      if (occurrence.prose !== undefined) {
        assertKnownCustomBlockInlineTags(
          occurrence.prose,
          options.configuration,
          options.configuration === undefined,
        );
      }
    }
    return [
      {
        ...occurrence,
        rawText: project(occurrence.rawText, `${path}.rawText`, "markdown")!,
        ...(occurrence.state === "untyped"
          ? {}
          : { rawValue: project(occurrence.rawValue, `${path}.rawValue`, "markdown") }),
        ...(occurrence.state === "untyped" || occurrence.value === undefined
          ? {}
          : { value: project(occurrence.value, `${path}.value`, "markdown") }),
        ...(occurrence.state === "untyped" || occurrence.prose === undefined
          ? {}
          : { prose: project(occurrence.prose, `${path}.prose`, "markdown") }),
      },
    ];
  });
  const projected = projectPublicEntry({
    ...entry,
    customBlockData: { ...entry.customBlockData, occurrences },
  });
  return {
    customBlocks: projected.customBlocks,
    customBlockData: projected.customBlockData,
  };
}

/** Projects entry-level prose and nested structure prose into the public snapshot. */
function projectEntryProse(
  entry: CssDocEntry,
  original: CssDocEntry,
  exampleIndices: number[],
  proseIndices: number[],
  project: ReturnType<typeof proseProjector>,
  { structure, variant }: ReturnType<typeof memberProjectors>,
  options: PublicModelOptions,
) {
  return {
    tokenProse: projectTextItems(entry.tokenProse, original.tokenProse, "tokenProse", project),
    examples: projectExamples(entry, original, exampleIndices, project, options),
    ...(entry.prose
      ? { prose: projectProseBodies(entry, original, proseIndices, project, options) }
      : {}),
    ...(entry.structure
      ? { structure: entry.structure.map((item, i) => structure(item, `structure[${i}]`)) }
      : {}),
    ...(entry.structureVariants
      ? {
          structureVariants: entry.structureVariants.map((item, i) =>
            variant(item, `structureVariants[${i}]`),
          ),
        }
      : {}),
    ...projectCustomBlocks(entry, original, project, options),
  };
}

/** Retains original indices after removing private items. */
function publicItemIndices(items: ReadonlyArray<{ private?: boolean }>): number[] {
  return items.flatMap((item, index) => (item.private ? [] : [index]));
}

/** Removes private annotations and private references while retaining public reference IDs. */
function projectPublicReferences(entry: CssDocEntry) {
  return {
    annotations: entry.annotations.filter((annotation) => !annotation.private),
    refs: entry.refs.filter((ref) => typeof ref !== "object" || !ref.private),
  };
}

/** Projects the prose-bearing member collections of an entry. */
function projectPublicMembers(
  entry: CssDocEntry,
  original: CssDocEntry,
  members: ReturnType<typeof memberProjectors>,
  project: ReturnType<typeof proseProjector>,
) {
  const { described, modifier, part } = members;
  const relatedIndices = publicItemIndices(original.related);
  return {
    modifiers: entry.modifiers.map((item, i) => modifier(item, `modifiers[${i}]`)),
    parts: entry.parts.map((item, i) => part(item, `parts[${i}]`)),
    shadowParts: entry.shadowParts.map((item, i) => part(item, `shadowParts[${i}]`)),
    pseudoElements: entry.pseudoElements.map((item, i) =>
      described(item, `pseudoElements[${i}]`, true),
    ),
    states: entry.states.map((item, i) => described(item, `states[${i}]`, true)),
    slots: entry.slots.map((item, i) => described(item, `slots[${i}]`, true)),
    cssPropertiesConsumed: entry.cssPropertiesConsumed.map((item, i) =>
      described(item, `cssPropertiesConsumed[${i}]`, true),
    ),
    cssPropertiesDeclared: entry.cssPropertiesDeclared.map((item, i) =>
      described(item, `cssPropertiesDeclared[${i}]`, true),
    ),
    functions: entry.functions.map((item, i) => described(item, `functions[${i}]`, true)),
    animations: entry.animations.map((item, i) => described(item, `animations[${i}]`, true)),
    layers: entry.layers.map((item, i) => described(item, `layers[${i}]`, true)),
    conditions: entry.conditions.map((item, i) => described(item, `conditions[${i}]`, true)),
    scopes: entry.scopes.map((item, i) => described(item, `scopes[${i}]`, true)),
    related: entry.related.map((item, i) => ({
      ...item,
      description: project(
        item.description,
        `related[${i}].description`,
        undefined,
        `related[${relatedIndices[i]}].description`,
        item.inheritedFrom,
      ),
    })),
    ...(entry.elements?.declarations
      ? {
          elements: {
            ...entry.elements,
            declarations: entry.elements.declarations.map((item, i) =>
              item.description === undefined
                ? item
                : described(item, `elements.declarations[${i}]`),
            ),
          },
        }
      : {}),
  };
}

/** Finds the original author of a single-value field. */
function fieldOrigin(
  entry: CssDocEntry,
  field: "summary" | "remarks" | "deprecated" | "structureDescription",
): CssDocEntry["inheritedFrom"] {
  if (entry.inheritedFields?.[field]) return entry.inheritedFields[field];
  const body = entry.prose?.find((candidate) => candidate.field === field);
  return body?.inheritedFrom;
}

/** Projects one entry's prose, references, and members for public serialization. */
function projectPublicRecord(original: CssDocEntry, options: PublicModelOptions): CssDocEntry {
  const entry = projectPublicEntry(original, {
    isCompositionPublic: (origin) => compositionOriginIsPublic(origin, original, options),
  });
  const exampleIndices = selectExampleIndices(original);
  const proseIndices =
    original.prose?.flatMap((body, index) => (body.private ? [] : [index])) ?? [];
  const project = proseProjector(original, options);
  const members = memberProjectors(project);
  const projected = {
    ...entry,
    summary: project(
      entry.summary,
      "summary",
      undefined,
      "summary",
      fieldOrigin(original, "summary"),
    ),
    remarks: project(
      entry.remarks,
      "remarks",
      undefined,
      "remarks",
      fieldOrigin(original, "remarks"),
    ),
    deprecated: project(
      entry.deprecated,
      "deprecated",
      undefined,
      "deprecated",
      fieldOrigin(original, "deprecated"),
    ),
    structureDescription: project(
      entry.structureDescription,
      "structureDescription",
      undefined,
      "structureDescription",
      fieldOrigin(original, "structureDescription"),
    ),
    ...projectPublicMembers(entry, original, members, project),
    ...projectPublicReferences(entry),
    ...projectEntryProse(entry, original, exampleIndices, proseIndices, project, members, options),
  };
  return projectPublicRelationships(projected, original, options);
}

/**
 * Project private content and private-target links without modifying the input model.
 *
 * A caller should supply lookups for the original source of every prose field.
 * Missing, ambiguous, and unavailable references become literal labels without publishing targets.
 * The returned strings contain literal labels as plain text; they must not be interpreted as
 * Markdown without separately preserving and escaping literal fragments.
 *
 * @param entries - Original records, including private reference targets.
 * @param options - Source lookups and optional rendering of literal labels.
 * @returns Public records with private content and target identities removed.
 * @throws If custom block contracts are inconsistent, inline tags cannot be interpreted safely,
 * or prose interpretations conflict.
 */
export function projectPublicModel(
  entries: readonly CssDocEntry[],
  options: PublicModelOptions,
): CssDocEntry[] {
  assertCustomBlockContracts(entries);
  return entries
    .filter((entry) => options.includeInternal || entry.visibility !== "internal")
    .map((original) => projectPublicRecord(original, options));
}
