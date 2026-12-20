/**
 * Pure markdown rendering of the `@cssdoc/core` model — no filesystem. {@link renderEntry} renders one
 * record, {@link renderIndex} the overview. The output targets `typedoc-plugin-markdown` /
 * `typedoc-vitepress-theme` conventions (GFM tables, Mermaid and authored example code fences, VitePress-safe
 * prose escaping), so CSS pages theme identically to a TypeDoc site.
 *
 * @module
 */
import {
  type CssDocEntry,
  type CssDocConfiguration,
  type CssReleaseStage,
  type ExampleFilter,
  literalMarkdownText,
  resolveEntryDestination,
  selectExampleIndices,
  stateSelector,
} from "@cssdoc/core";
import {
  canonicalSectionKey,
  defaultSectionOrder,
  formatPartPseudoRows,
  formatPartSurfaceRows,
  projectRenderSnapshot,
  resolveTargetedModifierRemarks,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
  type SectionKey,
} from "@cssdoc/index";
import { LESS_THAN_CHAR, MARKDOWN_BACKTICK_FENCE_LINE_PREFIX, PIPE_CHAR } from "@cssdoc/regex";

import { customBlockSection } from "./custom-blocks.ts";
import { fencedBlock } from "./fence.ts";
import { code, surfaceLabel, table, tag } from "./format.ts";
import { groupEntries } from "./group.ts";
import { modifierSections } from "./modifiers.ts";
import {
  cell,
  escProse,
  linkedDescription,
  linkedProse,
  proseCell,
  safeMarkdownBlock,
  sanitizeMarkdownLinks,
} from "./prose.ts";
import { remarkSections } from "./remarks.ts";
import { structureSections } from "./structure.ts";
import { tokenSection, type ResolveToken } from "./tokens.ts";

export { groupEntries, KIND_GROUPS } from "./group.ts";
export type { EntryGroup } from "./group.ts";
export type { ResolveToken } from "./tokens.ts";
export { DEFAULT_SECTION_ORDER } from "@cssdoc/index";
export type { SectionKey } from "@cssdoc/index";
export { cell, escProse, normalizeProseMarkdown } from "./prose.ts";

/** Matches custom inline aliases that require an active configuration. */
const CUSTOM_BLOCK_ALIAS_LOOKUP = /\{@(?:refalias|reference)\b/u;

/** Reports custom-block alias syntax that needs an active configuration. */
function hasCustomBlockAliasLookup(entry: CssDocEntry): boolean {
  return (
    entry.customBlockData?.occurrences.some((occurrence) =>
      [
        occurrence.rawText,
        ...(occurrence.state === "untyped" ? [] : [occurrence.rawValue, occurrence.prose]),
      ]
        .filter((text): text is string => typeof text === "string")
        .some((text) => CUSTOM_BLOCK_ALIAS_LOOKUP.test(text)),
    ) ?? false
  );
}

/** Resolve a record to a source link (file/line), for the "Source" line. Supplied by the caller. */
export type ResolveSource = (entry: CssDocEntry) =>
  | {
      /** Link to the source. */
      href: string;
      /** Link text; defaults to `source`. */
      label?: string;
    }
  | undefined;

/** Options controlling how one entry renders. */
export interface RenderEntryOptions {
  /** Active inline-tag vocabulary for source-aware link projection. */
  configuration?: CssDocConfiguration;
  /** Include private authoring content without public projection. */
  includePrivate?: boolean;
  /** Resolve private-link and annotation visibility in the original prose source. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Select rendered examples. Omit or pass null to show all examples. */
  exampleFilter?: ExampleFilter | null;
  /** Resolve a consumed token's type/value (adds Type + Value columns to "Tokens consumed"). */
  resolveToken?: ResolveToken;
  /** Resolve a record to a source link, rendered on the meta line as `**Source:** [label](href)`. */
  resolveSource?: ResolveSource;
  /**
   * Produce an include/usage snippet for a record, rendered as a fenced block in the "Usage" section
   * alongside any authored `@remarks usage` prose (e.g. the `@import` line and class-prefix convention).
   */
  importSnippet?: (entry: CssDocEntry) => string | undefined;
  /** Base href for resolved cross-links (defaults to `./`). Set to `""` to render related names without links. */
  baseHref?: string;
  /**
   * Resolve a bare class name to the component whose base class it is (for `@structure` sibling
   * references) — returns the component's name + page href, else `undefined`. Supplied by `buildCssApi`
   * from the full set of records; powers the "Subcomponents" section.
   */
  resolveComponent?: (className: string) =>
    | {
        /** Component record name. */
        name: string;
        /** URL of the component's page. */
        href: string;
      }
    | undefined;
  /**
   * Sibling records that declared `@memberOf` naming this record as their parent — the inverse
   * direction of `@structure` containment. Supplied by `buildCssApi` from the full set of records;
   * merged into the "Subcomponents" section alongside structurally-nested children. Supplying this
   * option to `buildCssApi` overrides its inferred members for each record.
   */
  members?: ReadonlyArray<{
    /** Member record name. */
    name: string;
    /** URL of the member's page, when known. */
    href?: string;
  }>;
  /** Reorder (or drop) the `##` sections; defaults to the standard section order. */
  sectionOrder?: readonly SectionKey[];
  /**
   * Emit the `## Annotations` section. Defaults to `true`; private content is filtered separately.
   */
  includeAnnotations?: boolean;
  /**
   * Emit object-model decorators (`@sealed`, `@frozen`, `@preventExtensions`, `@readonly`) on the
   * record meta line. Defaults to `false` so public emitters omit them by default.
   */
  includeDecorators?: boolean;
  /** Heading prefix for the page title (defaults to no prefix, i.e. just the record name). */
  headingPrefix?: string;
  /**
   * Which representation(s) the `## Structure` section emits: the text tree, the Mermaid flowchart,
   * or both. Defaults to `"both"`.
   */
  structureView?: "text" | "diagram" | "both";
  /**
   * How alternative DOM shapes (from top-level `@variant` blocks in `@structure`) render, when present:
   * `"diagram"` emits one combined flowchart with a labelled subgraph per variant; `"sections"` emits a
   * `### Variant: <name>` subsection per variant, each with its own text tree/diagram per
   * {@link structureView}. Defaults to `"diagram"`. Ignored when no `@variant` was authored.
   */
  structureVariantView?: "diagram" | "sections";
  /**
   * Optional CSS classes for HTML-preserving renderers (e.g. VitePress). Each key is opt-in; omit for
   * pure markdown. Values are used verbatim as the `class` attribute (multiple space-separated tokens
   * allowed). Renderers that strip unknown attributes (e.g. GitHub) drop the class but keep the text.
   */
  classNames?: {
    /**
     * Wrap deprecation output — the record-level `> [!WARNING]` banner and deprecated modifier-table
     * cells — in `<span class="…">`, e.g. `"-vendor-pill -color-warning"`.
     */
    deprecated?: string;
    /**
     * Per-stage classes for the release-stage marker on the header line (the HTML emitter's `badge`
     * analog). Only the current record's stage is applied; omit a stage for pure markdown there.
     */
    stage?: Partial<Record<CssReleaseStage, string>>;
    /** Wrap the "Interaction" marker on a JS-only (`@interaction`-flagged) modifier row. */
    interaction?: string;
    /** Wrap the "Alias" marker on a modifier row carrying an `@alias` mapping. */
    alias?: string;
    /** Wrap the "Affects" marker on a modifier row carrying an `@affects` descendant note. */
    affects?: string;
  };
}

/** Options controlling how the index renders. */
export interface RenderIndexOptions {
  /** Active inline-tag vocabulary for source-aware link projection. */
  configuration?: CssDocConfiguration;
  /** Include private authoring content without public projection. */
  includePrivate?: boolean;
  /** Resolve private-link visibility in the original prose source. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** The index H1 (defaults to `"CSS API reference"`). */
  title?: string;
  /** An intro paragraph under the H1. */
  intro?: string;
  /** Link prefix for page links (defaults to `"/"`; e.g. `"/api/css/"`). */
  baseHref?: string;
  /**
   * Explicit group order for the sidebar and index. Listed labels come first, in this order; any
   * unlisted group follows in the default order ({@link KIND_GROUPS} kinds, then custom `@group` groups
   * in first-appearance order). Omitted → the default order. See {@link groupEntries}.
   */
  groups?: readonly string[];
  /** Include records marked `{@private}`; defaults to false. */
  includeInternal?: boolean;
}

/** Stores the rendered lines for each reorderable page section. */
type Fragments = Record<string, string[]>;

/** Markdown reference context with optional build-specific related links. */
type MarkdownReferenceContext = ReferenceRenderContext & {
  resolveRelated?: (
    entry: CssDocEntry,
    related: CssDocEntry["related"][number],
    index: number,
  ) => string;
};

/** Renders the effective summary with its source-preserved links. */
function renderedSummary(
  summary: NonNullable<CssDocEntry["prose"]>[number],
  references: ReferenceRenderContext,
): string {
  return linkedProse(summary, references);
}

/** Leaves plain prose labels unescaped until the plain-prose renderer handles them. */
function projectionLiteral(text: string, mode: "plain" | "markdown", path: string): string {
  return mode === "plain" && (path.startsWith("prose[") || path.includes(".prose.text"))
    ? text
    : literalMarkdownText(text);
}

/** Builds the class and release line without inventing a selector. */
function entryIdentity(entry: CssDocEntry, options: RenderEntryOptions): string {
  const stage = entry.releaseStage
    ? tag(
        options.classNames?.stage?.[entry.releaseStage],
        entry.releaseStage,
        code(entry.releaseStage),
      )
    : "";
  return [
    entry.className ? code(entry.className) : "",
    stage,
    entry.visibility === "internal" ? "`internal`" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Formats the optional selector, metadata, and plain summary. */
function entryIdentityLines(
  entry: CssDocEntry,
  identity: string,
  hasSummaryBody: boolean,
): string[] {
  const summary = entry.summary && !hasSummaryBody ? escProse(entry.summary) : "";
  const text = [identity, summary].filter(Boolean).join(" — ");
  return text ? [text, ""] : [];
}

/** Builds the page title, class line, notices, and metadata. */
function entryHeader(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  references: ReferenceRenderContext,
): string[] {
  const prefix = options.headingPrefix ? `${options.headingPrefix} ` : "";
  const lines: string[] = [`# ${prefix}${escProse(entry.name)}`, ""];

  const summary = entry.prose?.find((body) => body.field === "summary");
  const identity = entryIdentity(entry, options);
  lines.push(...entryIdentityLines(entry, identity, Boolean(summary)));
  if (entry.summary && summary) {
    lines.push(renderedSummary(summary, references), "");
  }
  entryNotices(entry, options, lines, references);
  entryMetadata(entry, options, lines);
  return lines;
}

/** Adds deprecation and private-membership notices. */
function entryNotices(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  lines: string[],
  references: ReferenceRenderContext,
): void {
  if (entry.deprecated !== undefined) {
    const reason = entry.deprecated
      ? ` — ${linkedDescription(entry, entry.deprecated, references)}`
      : "";
    lines.push(
      "> [!WARNING]",
      `> ${tag(options.classNames?.deprecated, "Deprecated")}${reason}`,
      "",
    );
  }
  const restrictedParent = restrictedMembershipParent(entry);
  if (restrictedParent) {
    const parent = options.resolveComponent?.(restrictedParent);
    const parentLabel = parent
      ? `[${escProse(parent.name)}](${parent.href})`
      : code(restrictedParent);
    lines.push("> [!NOTE]", `> Only used within ${parentLabel}.`, "");
  }
}

/** Returns the parent whose resolved or legacy membership restricts this entry. */
function restrictedMembershipParent(entry: CssDocEntry): string | undefined {
  if (entry.membership?.status === "resolved") {
    return entry.membership.restricted ? entry.membership.parent.name : undefined;
  }
  return entry.membership === undefined && entry.memberOf?.private
    ? entry.memberOf.component
    : undefined;
}

/** Adds release metadata, decorators, and an optional source link. */
function entryMetadata(entry: CssDocEntry, options: RenderEntryOptions, lines: string[]): void {
  const meta: string[] = [];
  if (entry.since) meta.push(`**Since:** ${escProse(entry.since)}`);
  if (entry.group) meta.push(`**Group:** ${escProse(entry.group)}`);
  if (options.includeDecorators && entry.decorators?.length) {
    meta.push(`**Decorators:** ${entry.decorators.map((d) => code(`@${d}`)).join(" ")}`);
  }
  const src = options.resolveSource?.(entry);
  if (src) meta.push(`**Source:** [${escProse(src.label ?? "source")}](${src.href})`);
  if (meta.length > 0) lines.push(meta.join(" · "), "");
}

/** Renders example, usage, and annotation sections. */
function introductorySections(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
  references: ReferenceRenderContext,
): void {
  exampleSection(entry, options, fragments, references);
  annotationSection(entry, options, fragments);
}

/** Adds the examples section when filtered examples are available. */
function exampleSection(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
  references: ReferenceRenderContext,
): void {
  const examples = selectExampleIndices(entry, options.exampleFilter, options.includePrivate);
  if (examples.length > 0) {
    fragments.examples.push("## Examples", "");
    for (const index of examples) renderExample(entry, index, fragments.examples, references);
  }
}

/** Renders an example as prose or a language-fenced code block. */
function renderExample(
  entry: CssDocEntry,
  index: number,
  lines: string[],
  references: ReferenceRenderContext,
): void {
  const { text: raw, prose } = entry.examples[index];
  if (prose) {
    lines.push(
      linkedProse({ ...prose, text: prose.links?.length ? prose.text : raw }, references),
      "",
    );
    return;
  }
  const ex = raw.trim();
  // Fenced examples are Markdown; only bare code gets an inferred language fence.
  if (MARKDOWN_BACKTICK_FENCE_LINE_PREFIX.exec(ex) === null) {
    lines.push(...fencedBlock(ex.includes(LESS_THAN_CHAR) ? "html" : "css", ex), "");
  } else {
    lines.push(safeMarkdownBlock(ex), "");
  }
}

/** Renders annotation legends and refs when explicitly enabled. */
function annotationSection(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
): void {
  const annotations = entry.annotations ?? [];
  const refs = entry.refs ?? [];
  if ((annotations.length > 0 || refs.length > 0) && options.includeAnnotations !== false) {
    fragments.annotations.push("## Annotations", "");
    if (annotations.length > 0) {
      fragments.annotations.push(
        ...table(
          ["Ref", "Annotation"],
          annotations.map((a) => [code(String(a.ref)), cell(a.text).replaceAll("\n", "<br>")]),
        ),
      );
    }
    if (refs.length > 0) {
      fragments.annotations.push(
        `**Refs:** ${refs.map((r) => code(String(typeof r === "object" ? r.ref : r))).join(", ")}`,
        "",
      );
    }
  }
}

/** Renders tables for parts, shadow parts, pseudo-elements, states, and slots. */
function memberSections(
  entry: CssDocEntry,
  fragments: Fragments,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) =>
    proseCell(entry, text, references, origin ?? null);
  appendTableSection(
    fragments.parts,
    "Parts",
    ["Part", "Description"],
    entry.parts.map((part) => [
      surfaceLabel(part),
      description(part.description, part.inheritedDescription),
    ]),
  );
  appendTableSection(
    fragments.shadowParts,
    "Shadow parts",
    ["Part", "Description"],
    entry.shadowParts.map((part) => [
      code(`::part(${part.name})`),
      description(part.description, part.inheritedDescription),
    ]),
  );
  appendTableSection(
    fragments.pseudoElements,
    "Pseudo-elements",
    ["Pseudo-element", "Description"],
    [
      ...entry.pseudoElements.map((element) => [
        code(`::${element.name}`),
        description(element.description, element.inheritedDescription),
      ]),
      ...formatPartPseudoRows(entry.parts, code, description),
    ],
  );
  appendTableSection(
    fragments.states,
    "States",
    ["State", "Description"],
    [
      ...entry.states.map((state) => [
        code(stateSelector(state)),
        description(state.description, state.inheritedDescription),
      ]),
      ...formatPartSurfaceRows(entry.parts, code, description, "state"),
    ],
  );
  appendTableSection(
    fragments.slots,
    "Slots",
    ["Slot", "Description"],
    entry.slots.map((slot) => [
      slot.name ? code(slot.name) : "_(default)_",
      description(slot.description, slot.inheritedDescription),
    ]),
  );
}

/** Appends a Markdown table section only when it has rows. */
function appendTableSection(
  target: string[],
  title: string,
  headers: string[],
  rows: string[][],
): void {
  if (rows.length === 0) return;
  target.push(`## ${title}`, "", ...table(headers, rows));
}

/** Renders tables for declared properties, functions, animations, layers, and conditions. */
function declarationSections(
  entry: CssDocEntry,
  fragments: Fragments,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) =>
    proseCell(entry, text, references, origin ?? null);
  appendTableSection(
    fragments.cssProperties,
    "Custom properties",
    ["Property", "Type", "Initial value", "Description"],
    entry.cssPropertiesDeclared.map((property) => [
      code(property.name),
      code(property.syntax),
      code(property.initialValue),
      description(property.description, property.inheritedDescription),
    ]),
  );
  appendTableSection(
    fragments.functions,
    "Functions",
    ["Function", "Parameters", "Returns", "Description"],
    entry.functions.map((fn) => [
      code(fn.name),
      fn.parameters.length > 0 ? fn.parameters.map((parameter) => code(parameter)).join(", ") : "—",
      code(fn.result),
      description(fn.description, fn.inheritedDescription),
    ]),
  );
  appendTableSection(
    fragments.animations,
    "Animations",
    ["Animation", "Description"],
    entry.animations.map((animation) => [
      code(animation.name),
      description(animation.description, animation.inheritedDescription),
    ]),
  );
  appendTableSection(
    fragments.layers,
    "Cascade layers",
    ["Layer", "Description"],
    entry.layers.map((layer) => [
      code(layer.name),
      description(layer.description, layer.inheritedDescription),
    ]),
  );
  conditionSections(entry, fragments, description);
}

/** Renders condition and scope tables. */
function conditionSections(
  entry: CssDocEntry,
  fragments: Fragments,
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
): void {
  appendTableSection(
    fragments.conditions,
    "Conditions",
    ["Type", "Query", "Description"],
    entry.conditions.map((condition) => [
      condition.type,
      code(
        condition.containerName ? `${condition.containerName} ${condition.query}` : condition.query,
      ),
      description(condition.description, condition.inheritedDescription),
    ]),
  );
  appendTableSection(
    fragments.scopes,
    "CSS scopes",
    ["Prelude", "Description"],
    entry.scopes.map((scope) => [
      code(scope.prelude || "—"),
      description(scope.description, scope.inheritedDescription),
    ]),
  );
}

/** Renders links or plain names for related records. */
function relatedSection(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
  references: MarkdownReferenceContext,
): void {
  if (entry.related.length === 0 && !entry.selectorContexts?.length) return;
  const baseHref = options.baseHref ?? references.baseHref;
  if (entry.related.length > 0) {
    fragments.related.push("## Related", "");
    for (const [index, rel] of entry.related.entries()) {
      const link = relatedLink(entry, rel, index, baseHref, references);
      const description = rel.description
        ? ` — ${linkedDescription(entry, rel.description, references)}`
        : "";
      fragments.related.push(`- ${link}${description}`);
    }
    fragments.related.push("");
  }
  if (entry.selectorContexts?.length) {
    fragments.related.push(
      "## Selector contexts",
      "",
      ...entry.selectorContexts.map(({ target }) => `- ${literalMarkdownText(target.name)}`),
      "",
    );
  }
}

/** Renders a related name with an available destination, or without a link. */
function relatedLink(
  entry: CssDocEntry,
  related: CssDocEntry["related"][number],
  index: number,
  baseHref: string,
  references: MarkdownReferenceContext,
): string {
  if (!baseHref) return code(related.name);
  return references.resolveRelated?.(entry, related, index) ?? code(related.name);
}

/** Creates the initially empty built-in sections. */
function emptyFragments(): Fragments {
  return {
    examples: [],
    usage: [],
    annotations: [],
    customBlocks: [],
    modifiers: [],
    parts: [],
    shadowParts: [],
    pseudoElements: [],
    states: [],
    slots: [],
    structure: [],
    subcomponents: [],
    cssProperties: [],
    functions: [],
    animations: [],
    layers: [],
    conditions: [],
    scopes: [],
    tokensConsumed: [],
    compat: [],
    accessibility: [],
    related: [],
    see: [],
  };
}

/**
 * Render one record as a Markdown reference page without writing files.
 *
 * The passed record may itself be internal; collection-level record selection is the builder's
 * responsibility. Private prose is projected unless includePrivate is enabled. Supply lookupFor
 * for references in their original source scope; otherwise unverified links become literal labels
 * instead of exposing target identities. Output escapes Vue-sensitive prose and unsafe links.
 *
 * @param sourceEntry - Authoring record whose CSS facts and prose should be presented.
 * @param options - Section/example selection, visibility, links, source/token hooks, and display options.
 * @param context - Optional record-page destinations and provider link context.
 * @returns Markdown for the selected sections. This operation does not create or clean output files.
 */
export function renderEntry(
  sourceEntry: CssDocEntry,
  options: RenderEntryOptions = {},
  context?: MarkdownReferenceContext,
): string {
  if (options.configuration === undefined && hasCustomBlockAliasLookup(sourceEntry)) {
    throw new Error(
      "Cannot safely project custom block inline tag @refalias; supply its active configuration.",
    );
  }
  const references = context ?? { baseHref: options.baseHref ?? "./", extension: ".md" };
  const [entry] = projectRenderSnapshot([sourceEntry], {
    includePrivate: options.includePrivate,
    lookupFor: options.lookupFor,
    configuration: options.configuration,
    proseLookupFor: options.lookupFor
      ? undefined
      : () => ({ workspace: { complete: false, sources: [] } }),
    includeInternal: sourceEntry.visibility === "internal",
    literalText: projectionLiteral,
  });
  const targeted = resolveTargetedModifierRemarks(entry, {
    includePrivate: options.includePrivate,
  });
  const lines = entryHeader(entry, options, references);
  const fragments = emptyFragments();
  const dynamicRemarkSections = remarkSections(
    entry,
    options.importSnippet?.(entry),
    fragments,
    targeted.byModifier,
    references,
  );
  introductorySections(entry, options, fragments, references);
  fragments.customBlocks.push(...customBlockSection(entry, references));
  modifierSections(entry, options, fragments, targeted.byModifier, references);
  memberSections(entry, fragments, references);
  structureSections(entry, options, fragments);
  declarationSections(entry, fragments, references);
  tokenSection(entry, options.resolveToken, fragments.tokensConsumed, references);
  relatedSection(entry, options, fragments, references);
  const order = options.sectionOrder ?? defaultSectionOrder(dynamicRemarkSections);
  const rendered = new Set<SectionKey>();
  for (const requestedKey of order) {
    const key = canonicalSectionKey(requestedKey);
    if (rendered.has(key)) continue;
    rendered.add(key);
    lines.push(...(fragments[key] ?? []));
  }

  return sanitizeMarkdownLinks(`${lines.join("\n")}\n`);
}

/**
 * Render the index/overview page: records grouped by `@group` (or their kind), each a table with its
 * summary. See {@link groupEntries} for the grouping and order.
 */
export function renderIndex(
  entries: readonly CssDocEntry[],
  options: RenderIndexOptions = {},
  context?: ReferenceRenderContext,
): string {
  const projected = projectRenderSnapshot(entries, {
    includePrivate: options.includePrivate,
    includeInternal: options.includeInternal,
    lookupFor: options.lookupFor,
    configuration: options.configuration,
    literalText: projectionLiteral,
  });
  const baseHref = options.baseHref ?? "/";
  const references = context ?? { baseHref, extension: ".md" };
  const visibleEntries = options.includeInternal
    ? projected
    : projected.filter((entry) => entry.visibility !== "internal");
  const lines = [`# ${options.title ?? "CSS API reference"}`, ""];
  if (options.intro) lines.push(safeMarkdownBlock(options.intro), "");
  for (const group of groupEntries(visibleEntries, options.groups)) {
    lines.push(
      `## ${escProse(group.label)}`,
      "",
      ...table(
        ["Name", "Class", "Summary"],
        group.entries.map((e) => [
          `[${e.name}](${baseHref}${resolveEntryDestination(e, references.destinations)}.md)`,
          code(e.className),
          summaryCell(e, references),
        ]),
      ),
    );
  }

  return sanitizeMarkdownLinks(`${lines.join("\n")}\n`);
}

/** Renders linked summaries without allowing them to break their table cell. */
function summaryCell(entry: CssDocEntry, references: ReferenceRenderContext): string {
  const summary = entry.prose?.find((body) => body.field === "summary");
  if (!summary || !entry.summary) return cell(entry.summary);
  return renderedSummary(summary, references)
    .replaceAll(PIPE_CHAR, String.raw`\|`)
    .replaceAll("<br>\n", "<br>")
    .replaceAll("\n", "<br>");
}
