/**
 * Pure markdown rendering of the `@cssdoc/core` model — no filesystem. {@link renderEntry} renders one
 * record, {@link renderIndex} the overview. The output targets `typedoc-plugin-markdown` /
 * `typedoc-vitepress-theme` conventions (GFM tables, Mermaid and demo code fences, VitePress-safe
 * prose escaping), so CSS pages theme identically to a TypeDoc site.
 *
 * @module
 */
import {
  type CssDocEntry,
  type CssDocProseLink,
  type CssReleaseStage,
  type CssRecordKind,
  type ExampleFilter,
  type StructureNode,
  cardinalityToken,
  literalMarkdownText,
  parseStructureRecordRef,
  resolveEntryDestination,
  selectExampleIndices,
  toMermaid,
  toMermaidVariants,
} from "@cssdoc/core";
import { explicitModifierTarget } from "@cssdoc/core/selectors";
import {
  projectPublicSnapshot,
  linkedProseBody,
  resolveSnapshotProseLinks,
  resolveTargetedModifierRemarks,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
  type TargetedModifierRemark,
} from "@cssdoc/index";
import {
  type NamedRegExp,
  CSS_CLASS_REFERENCE,
  CSSDOC_STRUCTURE_SLOT_FULL,
  WHITESPACE_RUN,
  BACKTICK_CHAR,
  CSSDOC_CARDINALITY_KEYWORDS,
  DOT_CHAR,
  LESS_THAN_CHAR,
  MARKDOWN_BACKTICK_FENCE_LINE_PREFIX,
  PIPE_CHAR,
} from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import {
  linkedProse,
  safeMarkdownBlock,
  safeMarkdownProse,
  sanitizeMarkdownLinks,
} from "./prose.ts";

/** Matches whitespace runs when normalizing code spans. */
const WHITESPACE = new RegExp(WHITESPACE_RUN, "gu");

/** Wraps text in a code fence longer than any backtick run in the text. */
function fencedBlock(language: string, text: string): string[] {
  let longest = 2;
  let run = 0;
  for (const char of text) {
    run = char === BACKTICK_CHAR ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const fence = BACKTICK_CHAR.repeat(longest + 1);
  return [`${fence}${language}`, text, fence];
}

/**
 * Resolve a consumed custom property to its type/value for the "Tokens consumed" table. Supplied by the
 * caller; when absent, tokens are listed
 * without type/value columns.
 */
export type ResolveToken = (name: string) =>
  | {
      /** Token syntax, when known. */
      syntax?: string;
      /** Token value, when known. */
      value?: string;
    }
  | undefined;

/** Resolve a record to a source link (file/line), for the "Source" line. Supplied by the caller. */
export type ResolveSource = (entry: CssDocEntry) =>
  | {
      /** Link to the source. */
      href: string;
      /** Link text; defaults to `source`. */
      label?: string;
    }
  | undefined;

/**
 * The reorderable `##` sections of a record page. Remark kinds use `remarks:<kind>` keys; the
 * unkinded `@remarks` block uses `remarks`. Pass {@link RenderEntryOptions.sectionOrder} to reorder
 * or drop sections.
 */
export type SectionKey =
  | "examples"
  | "usage"
  | "annotations"
  | "modifiers"
  | "parts"
  | "shadowParts"
  | "pseudoElements"
  | "states"
  | "slots"
  | "structure"
  | "subcomponents"
  | "cssProperties"
  | "functions"
  | "animations"
  | "layers"
  | "conditions"
  | "scopes"
  | "tokensConsumed"
  | "remarks"
  | `remarks:${string}`
  | "compat"
  | "accessibility"
  | "related"
  | "see";

/** The default order of the reorderable `##` sections. */
export const DEFAULT_SECTION_ORDER: readonly SectionKey[] = [
  "examples",
  "usage",
  "annotations",
  "modifiers",
  "parts",
  "shadowParts",
  "pseudoElements",
  "states",
  "slots",
  "structure",
  "subcomponents",
  "cssProperties",
  "functions",
  "animations",
  "layers",
  "conditions",
  "scopes",
  "tokensConsumed",
  "remarks",
  "remarks:usage",
  "remarks:compat",
  "remarks:a11y",
  "remarks:see",
  "remarks:todo",
  "remarks:deprecation",
  "remarks:alias",
  "related",
];

/** Options controlling how one entry renders. */
export interface RenderEntryOptions {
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
   * alongside any authored `@usage` prose (e.g. the `@import` line and class-prefix convention).
   */
  importSnippet?: (entry: CssDocEntry) => string | undefined;
  /** Base href for `@related` cross-links (defaults to `./`). Set to `""` to render names without links. */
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
   * merged into the "Subcomponents" section alongside structurally-nested children.
   */
  members?: ReadonlyArray<{
    /** Member record name. */
    name: string;
    /** URL of the member's page. */
    href: string;
  }>;
  /** Reorder (or drop) the `##` sections; defaults to {@link DEFAULT_SECTION_ORDER}. */
  sectionOrder?: readonly SectionKey[];
  /**
   * Emit the `## Annotations` section. Annotations are internal guidance (like private remarks);
   * defaults to `false` so public emitters omit them by default.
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

/** Sidebar/index groups, in display order. Only kinds with records appear. */
export const KIND_GROUPS: ReadonlyArray<{
  /** Record kind assigned to this group. */
  kind: CssRecordKind;
  /** Group label shown in the index and sidebar. */
  label: string;
}> = [
  { kind: "component", label: "Components" },
  { kind: "utility", label: "Utilities" },
  { kind: "declaration", label: "Declarations" },
];

/** One sidebar/index group: a display label and the records under it (name-sorted, from `entries`). */
export interface EntryGroup {
  /** Group label shown in the index and sidebar. */
  label: string;
  /** Records in this group, sorted by name. */
  entries: CssDocEntry[];
}

/** Adds a record to its authored or kind-based display group. */
function addEntryToGroup(
  byLabel: Map<string, CssDocEntry[]>,
  kindLabel: Map<CssRecordKind, string>,
  entry: CssDocEntry,
): void {
  // An empty `@group` (a bare tag) is treated as absent, matching the per-page meta line's truthy check.
  const label = entry.group || kindLabel.get(entry.kind) || entry.kind;
  const bucket = byLabel.get(label);
  if (bucket) bucket.push(entry);
  else byLabel.set(label, [entry]);
}

/** Combines explicit group order with kind and authored groups. */
function orderedGroupLabels(
  groups: readonly string[] | undefined,
  customLabels: Iterable<string>,
): string[] {
  const order = new Set(groups);
  for (const group of KIND_GROUPS) order.add(group.label);
  for (const label of customLabels) order.add(label);
  return [...order];
}

/**
 * Bucket records into display groups for the sidebar and index. A record with `@group Foo` joins a group
 * labelled `Foo`; a record without one falls back to its {@link KIND_GROUPS} kind label. Order: any
 * `groups` labels first (in that order), then the kind groups in {@link KIND_GROUPS} order, then any
 * remaining custom groups in first-appearance order. Empty groups are dropped. A custom `@group` value
 * equal to a kind label merges into that kind group.
 *
 * Records are name-sorted internally, so the result is deterministic regardless of input order — both
 * within each group and across the first-appearance custom groups. (`buildCssApi` already name-sorts;
 * this keeps direct callers of {@link buildSidebar}/{@link renderIndex} consistent with it.)
 *
 * @param entries - The records to group.
 * @param groups - Optional explicit label order; see {@link RenderIndexOptions.groups}.
 * @returns The non-empty groups, in display order.
 */
export function groupEntries(
  entries: readonly CssDocEntry[],
  groups?: readonly string[],
): EntryGroup[] {
  const kindLabel = new Map(KIND_GROUPS.map((g) => [g.kind, g.label]));
  const byLabel = new Map<string, CssDocEntry[]>();
  for (const entry of [...entries].toSorted((a, b) => a.name.localeCompare(b.name))) {
    addEntryToGroup(byLabel, kindLabel, entry);
  }
  return orderedGroupLabels(groups, byLabel.keys()).flatMap((label) => {
    const grouped = byLabel.get(label);
    return grouped ? [{ label, entries: grouped }] : [];
  });
}

/** Recognizes unordered and ordered Markdown list markers. */
const LIST_ITEM_PREFIX: RegExp = /^(?:[-*+]|\d+\.) /u;

/**
 * Escape prose for VitePress markdown (which compiles through Vue's SFC parser): a raw `<tag>` reads as
 * an HTML element and `{{ }}` as interpolation. Code stays literal, including in Vue templates.
 */
export function escProse(text: string): string {
  return safeMarkdownProse(text);
}

/** A GFM table-cell-safe rendering of prose (escape pipes + Vue-unsafe chars; empty → em dash). */
export function cell(text: string | undefined): string {
  return text ? escProse(text).replaceAll(PIPE_CHAR, String.raw`\|`) : "—";
}

/** Uses a source body when matching descriptions agree on structured links. */
function proseCell(
  entry: CssDocEntry,
  text: string | undefined,
  references: ReferenceRenderContext,
): string {
  if (!text) return cell(text);
  const body = linkedProseBody(entry, text);
  if (!body) return cell(text);
  return linkedProse(body, references)
    .replaceAll(PIPE_CHAR, String.raw`\|`)
    .replaceAll("<br>\n", "<br>")
    .replaceAll("\n", "<br>");
}

/**
 * Normalize block-level prose for CommonMark: insert a blank line before any list marker (`- `, `* `,
 * `+ `, or `\d+. `) when the preceding non-empty line is not already a list item. Without this,
 * CommonMark treats the list items as paragraph continuation text.
 */
export function normalizeProseMarkdown(text: string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (LIST_ITEM_PREFIX.exec(line) !== null && out.length > 0) {
      const prev = out.at(-1)!;
      // Only insert a blank line when the previous non-empty line is not itself a list item.
      if (prev !== "" && LIST_ITEM_PREFIX.exec(prev) === null) out.push("");
    }
    out.push(line);
  }
  return out.join("\n");
}

/**
 * Render a status marker as a styleable tag. When `cls` is a non-empty class (a
 * {@link RenderEntryOptions.classNames} hook), wrap just the `label` word in `<span class="cls">…</span>`
 * — a compact pill/tag — and leave any surrounding prose (the deprecation reason, etc.) outside it. When
 * no class is given, fall back to `fallback` (defaults to `label`) so the pure-markdown output is
 * unchanged. The span is built outside {@link escProse}, so it passes through while prose stays escaped.
 */
function tag(cls: string | undefined, label: string, fallback: string = label): string {
  return cls ? `<span class="${cls}">${label}</span>` : fallback;
}

/** A code-span cell: collapse whitespace and escape pipes so it survives a GFM table row. */
function code(text: string | undefined): string {
  if (!text) return "—";
  return `\`${text
    .replaceAll(WHITESPACE, " ")
    .trim()
    .replaceAll(PIPE_CHAR, String.raw`\|`)}\``;
}

/** Render a GFM table from a header row and body rows (already-formatted cells). */
function table(headers: string[], rows: string[][]): string[] {
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
    "",
  ];
}

/** Match a `slot` / `slot[name="x"]` structure node (a light-DOM content region → the default/named slot). */
const SLOT_NODE: typeof CSSDOC_STRUCTURE_SLOT_FULL = CSSDOC_STRUCTURE_SLOT_FULL;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches class references while scanning structure selectors. */
const CLASS_REFERENCE = new RegExp(CSS_CLASS_REFERENCE, "gu") as typeof CSS_CLASS_REFERENCE;
/** Recognizes inline alias notes at the start of modifier descriptions. */
const ALIAS_PREFIX: RegExp = /^@alias\b\s*/u;
/** Captures an inline documentation link reference. */
const INLINE_LINK = /\{@link\s+(?!\s)(?<reference>[^}]+)\}/u as NamedRegExp<
  LocalCaptureNames["render.INLINE_LINK"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Every bare class in a selector, e.g. a comma-separated alternation list `.a, .b` → `["a", "b"]`. */
const allClasses = (selector: string): string[] =>
  [...selector.matchAll(CLASS_REFERENCE)].map((m) => m[1]);

/** Formats a parsed structure reference as a normalized selector. */
const normalizedStructureRefSelector = (ref: {
  kind?: string;
  name: string;
  private?: boolean;
}): string => {
  if (ref.kind) return `@${ref.kind} ${ref.name}${ref.private ? " restricted" : ""}`;
  return `@${ref.name}${ref.private ? " restricted" : ""}`;
};

/** Adds cardinality metadata to record refs throughout a structure tree. */
function normalizeStructureRefCardinality(nodes: readonly StructureNode[]): StructureNode[] {
  return nodes.map((node) => normalizeStructureRefCardinalityNode(node));
}

/** Normalizes structure refs recursively within one node and its variants. */
function normalizeStructureRefCardinalityNode(node: StructureNode): StructureNode {
  const children = normalizeStructureRefCardinality(node.children);
  const variants = node.variants?.map((variant) => ({
    ...variant,
    nodes: normalizeStructureRefCardinality(variant.nodes),
  }));
  const normalizedRef = structureRefCardinality(node);
  return {
    ...node,
    ...normalizedRef,
    children,
    ...(variants ? { variants } : {}),
  };
}

/** Extracts a supported cardinality profile from a structure record ref. */
function structureRefCardinality(
  node: StructureNode,
): { selector: string; cardinality: NonNullable<StructureNode["cardinality"]> } | undefined {
  const ref = parseStructureRecordRef(node.selector);
  if (!ref || (ref.kind && ref.kind !== "component") || node.cardinality) return undefined;
  const cardinality = ref.profile ? CSSDOC_CARDINALITY_KEYWORDS[ref.profile] : undefined;
  if (!cardinality) return undefined;
  return { selector: normalizedStructureRefSelector(ref), cardinality };
}

/** Strip a leading `.` or `#` so a co-located selector can be passed to a component resolver. */
const colocNormalize = (sel: string): string =>
  sel.startsWith(".") || sel.startsWith("#") ? sel.slice(1) : sel;

/**
 * The display label for one structure node, mirroring the flowchart's classification in plain text: a
 * `slot` → ‹content› / ‹content: name›; a sibling component (resolved via `resolveComponent`, and not
 * the record's own class `self`) → its component name; anything else → its selector. A trailing `(…)`
 * carries the kind tag (`component`) and/or the cardinality (`0..1` / `0..n` / `1..n`; absent =
 * required).
 *
 * A comma-separated selector list (`.col-header, .row-header`) reads as alternation — "one of these" —
 * so every resolved sibling component is joined with ` | `, not just the first.
 */
function structureLabel(
  node: StructureNode,
  self?: string,
  resolveComponent?: RenderEntryOptions["resolveComponent"],
): string {
  let { base, kind } = structureBase(node, self, resolveComponent);
  if (node.colocated) {
    const colocComponent = resolveComponent?.(colocNormalize(node.colocated));
    const colocName = colocComponent?.name ?? node.colocated;
    base = `${base} + ${colocName}`;
    kind = "component";
  }
  if (node.name) base = `${node.name} (${base})`;
  const tags = [kind, node.cardinality ? cardinalityToken(node.cardinality) : undefined].filter(
    Boolean,
  );
  const label = tags.length > 0 ? `${base} (${tags.join(", ")})` : base;
  return node.description ? `${label} — ${node.description}` : label;
}

/** Chooses a display label for a slot, component reference, sibling class, or selector. */
function structureBase(
  node: StructureNode,
  self?: string,
  resolveComponent?: RenderEntryOptions["resolveComponent"],
): { base: string; kind?: string } {
  const slot = SLOT_NODE.exec(node.selector);
  if (slot) return { base: slot[1] ? `‹content: ${slot[1]}›` : "‹content›" };
  const ref = parseStructureRecordRef(node.selector);
  if (ref && (!ref.kind || ref.kind === "component")) {
    const target = resolveComponent?.(ref.name)?.name ?? ref.name;
    return { base: ref.profile ? `${target}:${ref.profile}` : target, kind: "component" };
  }
  const resolved = allClasses(node.selector)
    .filter((c) => c !== self)
    .map((c) => resolveComponent?.(c))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  return resolved.length > 0
    ? { base: resolved.map((c) => c.name).join(" | "), kind: "component" }
    : { base: node.selector };
}

/** Flatten a `@structure` tree into indented text lines (two spaces per depth level). */
function renderTree(
  nodes: StructureNode[],
  self?: string,
  resolveComponent?: RenderEntryOptions["resolveComponent"],
  depth = 0,
): string[] {
  const out: string[] = [];
  for (const node of nodes) {
    if (node.scope !== undefined) {
      // @scope boundary: emit a labelled header at the current depth, then recurse into its children.
      out.push(
        `${"  ".repeat(depth)}@scope ${node.scope}`,
        ...renderTree(node.children, self, resolveComponent, depth + 1),
      );
      continue;
    }
    if (node.variants !== undefined) {
      // A nested `@variant` group: this position is exactly one of these alternatives.
      out.push(`${"  ".repeat(depth)}(choose one)`);
      node.variants.forEach((variant, i) => {
        out.push(
          `${"  ".repeat(depth + 1)}${variant.name ?? `Variant ${i + 1}`}`,
          ...renderTree(variant.nodes, self, resolveComponent, depth + 2),
        );
      });
      continue;
    }
    out.push(
      `${"  ".repeat(depth)}${structureLabel(node, self, resolveComponent)}`,
      ...renderTree(node.children, self, resolveComponent, depth + 1),
    );
  }
  return out;
}

/** The sibling components referenced anywhere across one or more structure trees, resolved + de-duped by name. */
type ResolvedSubcomponent = { name: string; href: string };

/** Adds a resolved component to the de-duplicated subcomponent map. */
function addSubcomponent(
  name: string,
  resolve: (className: string) => ResolvedSubcomponent | undefined,
  byName: Map<string, ResolvedSubcomponent>,
): void {
  const component = resolve(name);
  if (component) byName.set(component.name, component);
}

/** Collects component references from one structure node. */
function collectDirectSubcomponents(
  node: StructureNode,
  self: string,
  resolve: (className: string) => ResolvedSubcomponent | undefined,
  byName: Map<string, ResolvedSubcomponent>,
): void {
  const ref = parseStructureRecordRef(node.selector);
  if (ref && (!ref.kind || ref.kind === "component")) addSubcomponent(ref.name, resolve, byName);
  for (const match of node.selector.matchAll(CLASS_REFERENCE)) {
    if (match[1] !== self) addSubcomponent(match[1], resolve, byName);
  }
  if (node.colocated) addSubcomponent(colocNormalize(node.colocated), resolve, byName);
}

/** Collects components from each nested structure variant. */
function collectVariantSubcomponents(
  variants: StructureNode["variants"],
  self: string,
  resolve: (className: string) => ResolvedSubcomponent | undefined,
  byName: Map<string, ResolvedSubcomponent>,
): void {
  for (const variant of variants ?? []) {
    collectStructureSubcomponents(variant.nodes, self, resolve, byName);
  }
}

/** Recursively collects components from structure nodes and variants. */
function collectStructureSubcomponents(
  nodes: StructureNode[],
  self: string,
  resolve: (className: string) => ResolvedSubcomponent | undefined,
  byName: Map<string, ResolvedSubcomponent>,
): void {
  for (const node of nodes) {
    collectDirectSubcomponents(node, self, resolve, byName);
    collectStructureSubcomponents(node.children, self, resolve, byName);
    collectVariantSubcomponents(node.variants, self, resolve, byName);
  }
}

/** Collects unique component references from one or more structure trees. */
function subcomponentsOf(
  groups: readonly StructureNode[][],
  self: string,
  resolve: (className: string) => ResolvedSubcomponent | undefined,
): ResolvedSubcomponent[] {
  const byName = new Map<string, ResolvedSubcomponent>();
  for (const nodes of groups) collectStructureSubcomponents(nodes, self, resolve, byName);
  return [...byName.values()];
}

/** Stores the rendered lines for each reorderable page section. */
type Fragments = Record<string, string[]>;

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

/** Builds the page title, class line, notices, and metadata. */
function entryHeader(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  references: ReferenceRenderContext,
): string[] {
  const prefix = options.headingPrefix ? `${options.headingPrefix} ` : "";
  const lines: string[] = [`# ${prefix}${entry.name}`, ""];

  const stage = entry.releaseStage
    ? ` · ${tag(options.classNames?.stage?.[entry.releaseStage], entry.releaseStage, `\`${entry.releaseStage}\``)}`
    : "";
  const visibility = entry.visibility === "internal" ? " · `internal`" : "";
  const summary = entry.prose?.find((body) => body.field === "summary");
  lines.push(
    `\`${entry.className}\`${stage}${visibility}${entry.summary && !summary ? ` — ${escProse(entry.summary)}` : ""}`,
    "",
  );
  if (entry.summary && summary) {
    lines.push(renderedSummary(summary, references), "");
  }
  entryNotices(entry, options, lines);
  entryMetadata(entry, options, lines);
  return lines;
}

/** Adds deprecation and private-membership notices. */
function entryNotices(entry: CssDocEntry, options: RenderEntryOptions, lines: string[]): void {
  if (entry.deprecated) {
    lines.push(
      "> [!WARNING]",
      `> ${tag(options.classNames?.deprecated, "Deprecated")} — ${escProse(entry.deprecated)}`,
      "",
    );
  }
  if (entry.memberOf?.private) {
    const parent = options.resolveComponent?.(entry.memberOf.component);
    const parentLabel = parent
      ? `[${escProse(parent.name)}](${parent.href})`
      : `\`${entry.memberOf.component}\``;
    lines.push("> [!NOTE]", `> Only used within ${parentLabel}.`, "");
  }
}

/** Adds release metadata, decorators, and an optional source link. */
function entryMetadata(entry: CssDocEntry, options: RenderEntryOptions, lines: string[]): void {
  const meta: string[] = [];
  if (entry.since) meta.push(`**Since:** ${escProse(entry.since)}`);
  if (entry.group) meta.push(`**Group:** ${escProse(entry.group)}`);
  if (options.includeDecorators && entry.decorators?.length) {
    meta.push(`**Decorators:** ${entry.decorators.map((d) => `\`@${d}\``).join(" ")}`);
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

/** Prose body queued for a rendered remarks section. */
type RemarkSectionBody = {
  text: string;
  mode: "plain" | "markdown";
  span?: { start: number; end: number };
  listItem?: boolean;
  links?: readonly CssDocProseLink[];
};

/** Display labels for built-in remark kinds. */
const REMARK_SECTION_TITLES: Readonly<Record<string, string>> = {
  usage: "Usage",
  compat: "Browser support",
  a11y: "Accessibility",
  see: "See also",
  todo: "To-do",
  deprecation: "Deprecation",
  alias: "Alias",
};

/** Builds the rendered section title for one remark kind. */
function remarkSectionTitle(kind: string | undefined): string {
  if (!kind) return "Remarks";
  return (
    REMARK_SECTION_TITLES[kind] ??
    kind
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

/** Collects record-level remarks while leaving resolved targeted guidance beside its modifier. */
function collectRemarkSections(
  entry: CssDocEntry,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
): Map<string | undefined, RemarkSectionBody[]> {
  const sections = new Map<string | undefined, RemarkSectionBody[]>();
  collectProseRemarks(entry, sections, targetedRemarkSpans(targeted));
  collectLegacyRemarks(entry, sections);
  sortRemarkSections(sections);
  return sections;
}

/** Lists source spans consumed by modifier-row guidance. */
function targetedRemarkSpans(
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
): ReadonlySet<string> {
  return new Set(
    [...targeted.values()].flatMap((remarks) =>
      remarks.map(({ span }) => `${span.start}:${span.end}`),
    ),
  );
}

/** Adds one body to its remark-kind section. */
function addRemarkBody(
  sections: Map<string | undefined, RemarkSectionBody[]>,
  kind: string | undefined,
  body: RemarkSectionBody,
): void {
  const bodies = sections.get(kind) ?? [];
  bodies.push(body);
  sections.set(kind, bodies);
}

/** Collects source-mapped remarks and the legacy usage field. */
function collectProseRemarks(
  entry: CssDocEntry,
  sections: Map<string | undefined, RemarkSectionBody[]>,
  targetedSpans: ReadonlySet<string>,
): void {
  for (const body of entry.prose ?? []) {
    if (
      body.tag === "remarks" &&
      body.enabled !== false &&
      !targetedSpans.has(`${body.span.start}:${body.span.end}`)
    ) {
      addRemarkBody(sections, body.remarkKind, {
        text: body.text,
        mode: body.mode,
        span: body.span,
        links: body.links,
      });
    }
    if (body.field === "usage" && entry.usage) {
      addRemarkBody(sections, "usage", { text: entry.usage, mode: body.mode, span: body.span });
    }
  }
}

/** Adds model-only prose retained from legacy tags or manually constructed entries. */
function collectLegacyRemarks(
  entry: CssDocEntry,
  sections: Map<string | undefined, RemarkSectionBody[]>,
): void {
  if (entry.usage && !entry.prose?.some((body) => body.field === "usage")) {
    addRemarkBody(sections, "usage", { text: entry.usage, mode: "markdown" });
  }
  if (entry.remarks && !entry.prose?.some((body) => body.field === "remarks")) {
    addRemarkBody(sections, undefined, { text: entry.remarks, mode: "markdown" });
  }
  for (const { text } of entry.compat) {
    addRemarkBody(sections, "compat", { text, mode: "markdown", listItem: true });
  }
  if (entry.accessibility) {
    addRemarkBody(sections, "a11y", { text: entry.accessibility, mode: "markdown" });
  }
  for (const { text } of entry.see) {
    addRemarkBody(sections, "see", { text, mode: "plain", listItem: true });
  }
}

/** Keeps authored bodies within each section in source order. */
function sortRemarkSections(sections: Map<string | undefined, RemarkSectionBody[]>): void {
  for (const bodies of sections.values()) {
    bodies.sort(
      (a, b) =>
        (a.span?.start ?? Number.MAX_SAFE_INTEGER) - (b.span?.start ?? Number.MAX_SAFE_INTEGER),
    );
  }
}

/** Renders one remark body according to its retained prose mode. */
function renderRemarkBody(body: RemarkSectionBody, references: ReferenceRenderContext): string {
  if (body.listItem) return `- ${escProse(body.text)}`;
  return linkedProse(body, references, normalizeProseMarkdown);
}

/** Appends one section's authored bodies and optional usage import without replacing fragments. */
function appendRemarkSection(
  lines: string[],
  kind: string | undefined,
  bodies: readonly RemarkSectionBody[],
  importSnippet: string | undefined,
  references: ReferenceRenderContext,
): void {
  lines.push(`## ${remarkSectionTitle(kind)}`, "");
  for (const body of bodies) {
    lines.push(renderRemarkBody(body, references), "");
  }
  if (kind === "usage" && importSnippet) lines.push(...fencedBlock("css", importSnippet), "");
}

/** Renders each populated remark-kind section and retains import-only usage sections. */
function remarkSections(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): SectionKey[] {
  const sections = collectRemarkSections(entry, targeted);
  const importSnippet = options.importSnippet?.(entry);
  if (importSnippet && !sections.has("usage")) sections.set("usage", []);
  for (const [kind, bodies] of sections) {
    const key = kind === undefined ? "remarks" : `remarks:${kind}`;
    const lines = fragments[key] ?? [];
    fragments[key] = lines;
    appendRemarkSection(lines, kind, bodies, importSnippet, references);
  }
  return [...sections.keys()]
    .filter((kind): kind is string => kind !== undefined)
    .map((kind): SectionKey => `remarks:${kind}`);
}

/** Renders annotation legends and refs when explicitly enabled. */
function annotationSection(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
): void {
  const annotations = entry.annotations ?? [];
  const refs = entry.refs ?? [];
  if ((annotations.length > 0 || refs.length > 0) && options.includeAnnotations) {
    fragments.annotations.push("## Annotations", "");
    if (annotations.length > 0) {
      fragments.annotations.push(
        ...table(
          ["Ref", "Annotation"],
          annotations.map((a) => [`\`${a.ref}\``, cell(a.text.replaceAll("\n", "<br>"))]),
        ),
      );
    }
    if (refs.length > 0) {
      fragments.annotations.push(
        `**Refs:** ${refs.map((r) => `\`${typeof r === "object" ? r.ref : r}\``).join(", ")}`,
        "",
      );
    }
  }
}

/** Builds the modifier table when the record has modifiers. */
function modifierSections(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): void {
  if (entry.modifiers.length > 0) {
    const description = (text: string | undefined) => proseCell(entry, text, references);
    const rows = entry.modifiers.map((m) =>
      modifierRow(m, options, targeted.get(m.name) ?? [], description, references),
    );
    fragments.modifiers.push("## Modifiers", "", ...table(["Modifier", "Description"], rows));
  }
}

/** Renders a documentation name alongside its selector when explicit. */
function surfaceLabel(item: { name: string; selector?: string }): string {
  return item.selector ? `${code(item.name)} (${code(item.selector)})` : code(`.${item.name}`);
}

/** Renders a modifier row with its status, interaction, or affects marker. */
function modifierRow(
  m: CssDocEntry["modifiers"][number],
  options: RenderEntryOptions,
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined) => string,
  references: ReferenceRenderContext,
): string[] {
  const aliasFromDescription: { canonical?: string; note?: string } | undefined =
    !m.alias && m.description?.match(ALIAS_PREFIX)
      ? { note: m.description.replace(ALIAS_PREFIX, "").trim() }
      : undefined;
  const alias = m.alias ?? aliasFromDescription;
  const row =
    m.deprecated || alias
      ? modifierStatusRow(
          m,
          options,
          alias,
          Boolean(aliasFromDescription),
          targeted,
          description,
          references,
        )
      : m.interaction
        ? interactionModifierRow(m, options, description)
        : [surfaceLabel(m), description(m.description)];
  if (m.affects?.length) {
    const note = affectsModifierNote(m, options).replaceAll(PIPE_CHAR, String.raw`\|`);
    row[1] = row[1] ? `${row[1]} ${note}` : note;
  }
  return row;
}

/** Formats the interaction marker for one modifier row. */
function interactionModifierRow(
  modifier: CssDocEntry["modifiers"][number],
  options: RenderEntryOptions,
  description: (text: string | undefined) => string,
): string[] {
  const marker = tag(options.classNames?.interaction, "Interaction", "_Interaction_");
  const safeMarker = marker.replaceAll(PIPE_CHAR, String.raw`\|`);
  const cellText = modifier.description
    ? `${safeMarker} — ${description(modifier.description)}`
    : safeMarker;
  return [surfaceLabel(modifier), cellText];
}

/** Formats the affects marker and its source-preserving target references. */
function affectsModifierNote(
  modifier: CssDocEntry["modifiers"][number],
  options: RenderEntryOptions,
): string {
  const marker = tag(options.classNames?.affects, "Affects", "_Affects_");
  const notes = (modifier.affects ?? []).map((affect) => {
    const target = code(affect.target);
    return affect.description ? `${target} — ${escProse(affect.description)}` : target;
  });
  return `${marker}: ${notes.join("; ")}`;
}

/** Formats a modifier deprecation marker and its replacement advice. */
function deprecatedModifierNote(
  modifier: CssDocEntry["modifiers"][number],
  options: RenderEntryOptions,
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string | undefined {
  if (!modifier.deprecated) return undefined;
  const via = modifier.deprecated.canonical
    ? `use ${code(explicitModifierTarget(modifier.deprecated.target) ?? `.${modifier.deprecated.canonical}`)}.`
    : (modifier.deprecated.note ?? "");
  const marker = tag(options.classNames?.deprecated, "Deprecated", "_Deprecated_");
  const details = modifierNoteDetails(via, "deprecation", targeted, references);
  return details.length > 0 ? `${marker} — ${details.join(" ")}` : marker;
}

/** Formats an alias marker and its canonical target or note. */
function aliasModifierNote(
  alias: { canonical?: string; target?: string; note?: string } | undefined,
  options: RenderEntryOptions,
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string | undefined {
  if (!alias) return undefined;
  const canonicalLink = aliasCanonicalLink(alias);
  const via = canonicalLink
    ? `maps to ${code(explicitModifierTarget(alias.target) ?? `.${canonicalLink}`)}.`
    : (alias.note?.replace(INLINE_LINK, "").trim() ?? "");
  const marker = tag(options.classNames?.alias, "Alias", "_Alias_");
  const details = modifierNoteDetails(via, "alias", targeted, references);
  return details.length > 0 ? `${marker} — ${details.join(" ")}` : marker;
}

/** Extracts a legacy link target when an alias has no explicit canonical. */
function aliasCanonicalLink(alias: { canonical?: string; note?: string }): string | undefined {
  if (alias.canonical) return alias.canonical;
  const link = alias.note?.match(INLINE_LINK)?.[1];
  return link?.startsWith(DOT_CHAR) ? link.slice(1) : link;
}

/** Escapes the base relationship note and any targeted prose for one status marker. */
function modifierNoteDetails(
  via: string,
  kind: "deprecation" | "alias",
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string[] {
  return [
    ...(via ? [escProse(via)] : []),
    ...targeted
      .filter((remark) => remark.kind === kind)
      .map((remark) => linkedProse(remark, references)),
  ];
}

/** Combines deprecation, alias, and description text for a modifier row. */
function modifierStatusRow(
  m: CssDocEntry["modifiers"][number],
  options: RenderEntryOptions,
  alias: { canonical?: string; target?: string; note?: string } | undefined,
  aliasFromDescription: boolean,
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined) => string,
  references: ReferenceRenderContext,
): string[] {
  const notes = [
    deprecatedModifierNote(m, options, targeted, references),
    aliasModifierNote(alias, options, targeted, references),
  ]
    .filter((note): note is string => note !== undefined)
    .map((note) => note.replaceAll(PIPE_CHAR, String.raw`\|`));
  if (m.description && !aliasFromDescription) notes.push(description(m.description));
  return [surfaceLabel(m), notes.join(" ")];
}

/** Renders tables for parts, shadow parts, pseudo-elements, states, and slots. */
function memberSections(
  entry: CssDocEntry,
  fragments: Fragments,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined) => proseCell(entry, text, references);
  appendTableSection(
    fragments.parts,
    "Parts",
    ["Part", "Description"],
    entry.parts.map((part) => [surfaceLabel(part), description(part.description)]),
  );
  appendTableSection(
    fragments.shadowParts,
    "Shadow parts",
    ["Part", "Description"],
    entry.shadowParts.map((part) => [`\`::part(${part.name})\``, description(part.description)]),
  );
  appendTableSection(
    fragments.pseudoElements,
    "Pseudo-elements",
    ["Pseudo-element", "Description"],
    entry.pseudoElements.map((element) => [
      `\`::${element.name}\``,
      description(element.description),
    ]),
  );
  appendTableSection(
    fragments.states,
    "States",
    ["State", "Description"],
    entry.states.map((state) => [
      `\`${
        state.kind === "custom"
          ? `:state(${state.name})`
          : state.kind === "pseudo-class"
            ? `:${state.name}`
            : state.kind === "attribute"
              ? (state.selector ?? `[${state.name}]`)
              : `.${state.name}`
      }\``,
      description(state.description),
    ]),
  );
  appendTableSection(
    fragments.slots,
    "Slots",
    ["Slot", "Description"],
    entry.slots.map((slot) => [
      slot.name ? `\`${slot.name}\`` : "_(default)_",
      description(slot.description),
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

/** Renders structure views and returns resolved child components. */
function renderStructureContent(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
): Array<{ name: string; href: string }> {
  if (!entry.structure?.length && !entry.structureVariants?.length) return [];
  fragments.structure.push("## Structure", "");
  if (entry.structureDescription) {
    fragments.structure.push(safeMarkdownBlock(entry.structureDescription), "");
  }
  const { variants, normalizedStructure } = normalizedStructureContent(entry);
  // Both views classify each node (root / part / slot / sibling component): `self` keeps the record's
  // own class from reading as a sibling, and `resolveComponent` resolves siblings to component names.
  const self = entry.className.startsWith(DOT_CHAR) ? entry.className.slice(1) : entry.className;
  const view = options.structureView ?? "both";
  renderStructureViews(variants, normalizedStructure, self, view, options, fragments.structure);
  return structureSubcomponents(variants, normalizedStructure, self, options.resolveComponent);
}

/** Normalizes structures and variants before their Markdown rendering. */
function normalizedStructureContent(entry: CssDocEntry): {
  variants: CssDocEntry["structureVariants"];
  normalizedStructure: StructureNode[];
} {
  return {
    variants: entry.structureVariants?.map((variant) => ({
      ...variant,
      nodes: normalizeStructureRefCardinality(variant.nodes),
    })),
    normalizedStructure: normalizeStructureRefCardinality(entry.structure ?? []),
  };
}

/** Resolves the child components referenced by a normalized structure. */
function structureSubcomponents(
  variants: CssDocEntry["structureVariants"],
  normalizedStructure: StructureNode[],
  self: string,
  resolveComponent: RenderEntryOptions["resolveComponent"],
): Array<{ name: string; href: string }> {
  if (!resolveComponent) return [];
  const groups = variants?.length
    ? variants.map((variant) => variant.nodes)
    : [normalizedStructure];
  return subcomponentsOf(groups, self, resolveComponent);
}

/** Renders structure content and its combined subcomponent section. */
function structureSections(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
): void {
  // Structural children and declared sibling members both populate the Subcomponents section.
  const structuralSubs = renderStructureContent(entry, options, fragments);
  subcomponentSection(structuralSubs, options, fragments);
}

/** Merges structural and declared members into a sorted link list. */
function subcomponentSection(
  structuralSubs: Array<{ name: string; href: string }>,
  options: RenderEntryOptions,
  fragments: Fragments,
): void {
  const membersByName = new Map(structuralSubs.map((s) => [s.name, s]));
  for (const m of options.members ?? []) membersByName.set(m.name, m);
  if (membersByName.size > 0) {
    fragments.subcomponents.push("## Subcomponents", "");
    for (const s of [...membersByName.values()].toSorted((a, b) => a.name.localeCompare(b.name))) {
      fragments.subcomponents.push(`- [${escProse(s.name)}](${s.href})`);
    }
    fragments.subcomponents.push("");
  }
}

/** Selects single-tree or variant rendering based on options. */
function renderStructureViews(
  variants: CssDocEntry["structureVariants"],
  normalizedStructure: StructureNode[],
  self: string,
  view: NonNullable<RenderEntryOptions["structureView"]>,
  options: RenderEntryOptions,
  lines: string[],
): void {
  if (!variants?.length) {
    renderSingleStructure(normalizedStructure, self, view, options, lines);
    return;
  }
  if ((options.structureVariantView ?? "diagram") === "sections") {
    renderVariantSections(variants, self, view, options, lines);
  } else {
    renderCombinedVariants(variants, self, view, options, lines);
  }
}

/** Renders one structure as text, a diagram, or both. */
function renderSingleStructure(
  structure: StructureNode[],
  self: string,
  view: NonNullable<RenderEntryOptions["structureView"]>,
  options: RenderEntryOptions,
  lines: string[],
): void {
  if (view !== "diagram") {
    lines.push(
      ...fencedBlock("text", renderTree(structure, self, options.resolveComponent).join("\n")),
      "",
    );
  }
  if (view === "text") return;
  const mermaid = toMermaid(structure, { self, resolveComponent: options.resolveComponent });
  if (mermaid) lines.push(...fencedBlock("mermaid", mermaid), "");
}

/** Renders all variants as text blocks and/or one combined diagram. */
function renderCombinedVariants(
  variants: NonNullable<CssDocEntry["structureVariants"]>,
  self: string,
  view: NonNullable<RenderEntryOptions["structureView"]>,
  options: RenderEntryOptions,
  lines: string[],
): void {
  if (view !== "diagram") {
    variants.forEach((variant, i) => {
      lines.push(
        `\`// Variant: ${variant.name ?? `Variant ${i + 1}`}\``,
        "",
        ...fencedBlock(
          "text",
          renderTree(variant.nodes, self, options.resolveComponent).join("\n"),
        ),
        "",
      );
    });
  }
  if (view !== "text") {
    const mermaid = toMermaidVariants(variants, {
      self,
      resolveComponent: options.resolveComponent,
    });
    if (mermaid) lines.push(...fencedBlock("mermaid", mermaid), "");
  }
}

/** Renders each structure variant in its own subsection. */
function renderVariantSections(
  variants: NonNullable<CssDocEntry["structureVariants"]>,
  self: string,
  view: NonNullable<RenderEntryOptions["structureView"]>,
  options: RenderEntryOptions,
  lines: string[],
): void {
  variants.forEach((variant, i) => {
    lines.push(`### Variant: ${variant.name ?? `Variant ${i + 1}`}`, "");
    if (view !== "diagram") {
      lines.push(
        ...fencedBlock(
          "text",
          renderTree(variant.nodes, self, options.resolveComponent).join("\n"),
        ),
        "",
      );
    }
    if (view !== "text") {
      const mermaid = toMermaid(variant.nodes, {
        self,
        resolveComponent: options.resolveComponent,
      });
      if (mermaid) lines.push(...fencedBlock("mermaid", mermaid), "");
    }
  });
}

/** Renders tables for declared properties, functions, animations, layers, and conditions. */
function declarationSections(
  entry: CssDocEntry,
  fragments: Fragments,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined) => proseCell(entry, text, references);
  appendTableSection(
    fragments.cssProperties,
    "Custom properties",
    ["Property", "Type", "Default", "Description"],
    entry.cssPropertiesDeclared.map((property) => [
      `\`${property.name}\``,
      code(property.syntax),
      code(property.defaultValue),
      description(property.description),
    ]),
  );
  appendTableSection(
    fragments.functions,
    "Functions",
    ["Function", "Parameters", "Returns", "Description"],
    entry.functions.map((fn) => [
      `\`${fn.name}\``,
      fn.parameters.length > 0
        ? fn.parameters.map((parameter) => `\`${parameter}\``).join(", ")
        : "—",
      code(fn.result),
      description(fn.description),
    ]),
  );
  appendTableSection(
    fragments.animations,
    "Animations",
    ["Animation", "Description"],
    entry.animations.map((animation) => [
      `\`${animation.name}\``,
      description(animation.description),
    ]),
  );
  appendTableSection(
    fragments.layers,
    "Cascade layers",
    ["Layer", "Description"],
    entry.layers.map((layer) => [`\`${layer.name}\``, description(layer.description)]),
  );
  conditionSections(entry, fragments, description);
}

/** Renders condition and scope tables. */
function conditionSections(
  entry: CssDocEntry,
  fragments: Fragments,
  description: (text: string | undefined) => string,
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
      description(condition.description),
    ]),
  );
  appendTableSection(
    fragments.scopes,
    "CSS scopes",
    ["Prelude", "Description"],
    entry.scopes.map((scope) => [code(scope.prelude || "—"), description(scope.description)]),
  );
}

/** Renders consumed-token and trailing prose sections. */
function trailingSections(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
): void {
  tokenSection(entry, options, fragments);
  trailingProseSections(entry, options, fragments);
}

/** Maps retained 0.x section names to their 1.0 remark-kind keys. */
function canonicalSectionKey(key: SectionKey): SectionKey {
  switch (key) {
    case "usage":
      return "remarks:usage";
    case "compat":
      return "remarks:compat";
    case "accessibility":
      return "remarks:a11y";
    case "see":
      return "remarks:see";
    default:
      return key;
  }
}

/** Builds one consumed-token row using the configured token resolver. */
function resolvedTokenRow(
  token: CssDocEntry["cssPropertiesConsumed"][number],
  resolve: NonNullable<RenderEntryOptions["resolveToken"]>,
  hasDescriptions: boolean,
): string[] {
  const info = resolve(token.name);
  const row = [`\`${token.name}\``, code(info?.syntax), code(info?.value)];
  if (hasDescriptions) row.push(cell(token.description));
  return row;
}

/** Renders consumed tokens with resolved type and value columns. */
function renderResolvedTokens(
  consumed: CssDocEntry["cssPropertiesConsumed"],
  resolve: NonNullable<RenderEntryOptions["resolveToken"]>,
  hasDescriptions: boolean,
  lines: string[],
): void {
  const headers = hasDescriptions
    ? ["Token", "Type", "Value", "Description"]
    : ["Token", "Type", "Value"];
  lines.push(
    ...table(
      headers,
      consumed.map((token) => resolvedTokenRow(token, resolve, hasDescriptions)),
    ),
  );
}

/** Renders consumed tokens as a Markdown bullet list. */
function renderTokenBullets(consumed: CssDocEntry["cssPropertiesConsumed"], lines: string[]): void {
  for (const token of consumed) {
    const description = token.description ? ` — ${escProse(token.description)}` : "";
    lines.push(`- \`${token.name}\`${description}`);
  }
  lines.push("");
}

/** Renders consumed custom properties not declared by the same record. */
function tokenSection(entry: CssDocEntry, options: RenderEntryOptions, fragments: Fragments): void {
  // A `@property`-declared property is the component's own knob — keep it out of "Tokens consumed".
  const declaredNames = new Set(entry.cssPropertiesDeclared.map((p) => p.name));
  const consumed = entry.cssPropertiesConsumed.filter((t) => !declaredNames.has(t.name));
  if (consumed.length === 0 && entry.tokenProse.length === 0) return;
  const lines = fragments.tokensConsumed;
  lines.push("## Tokens consumed", "");
  for (const prose of entry.tokenProse) lines.push(escProse(prose.text), "");
  if (consumed.length === 0) return;
  const hasDescriptions = consumed.some((token) => token.description);
  if (options.resolveToken) {
    renderResolvedTokens(consumed, options.resolveToken, hasDescriptions, lines);
  } else {
    renderTokenBullets(consumed, lines);
  }
}

/** Renders related-record content. */
function trailingProseSections(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
): void {
  relatedSection(entry, options, fragments);
}

/** Renders links or plain names for related records. */
function relatedSection(
  entry: CssDocEntry,
  options: RenderEntryOptions,
  fragments: Fragments,
): void {
  if (entry.related.length > 0) {
    const baseHref = options.baseHref ?? "./";
    fragments.related.push("## Related", "");
    for (const rel of entry.related) {
      const link = baseHref
        ? `[${escProse(rel.name)}](${baseHref}${rel.name}.md)`
        : `\`${rel.name}\``;
      fragments.related.push(
        `- ${link}${rel.description ? ` — ${escProse(rel.description)}` : ""}`,
      );
    }
    fragments.related.push("");
  }
}

/** Creates the initially empty built-in sections. */
function emptyFragments(): Fragments {
  return {
    examples: [],
    usage: [],
    annotations: [],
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

/** Render one record to a markdown page. */
export function renderEntry(
  sourceEntry: CssDocEntry,
  options: RenderEntryOptions = {},
  context?: ReferenceRenderContext,
): string {
  const references = context ?? { baseHref: options.baseHref ?? "./", extension: ".md" };
  const projection = {
    includePrivate: options.includePrivate,
    lookupFor: options.lookupFor,
    includeInternal: sourceEntry.visibility === "internal",
    literalText: projectionLiteral,
  } satisfies Parameters<typeof projectPublicSnapshot>[1];
  const [entry] = options.includePrivate
    ? resolveSnapshotProseLinks([sourceEntry], projection)
    : projectPublicSnapshot([sourceEntry], projection);
  const targeted = resolveTargetedModifierRemarks(entry, {
    includePrivate: options.includePrivate,
  });
  const lines = entryHeader(entry, options, references);
  const fragments = emptyFragments();
  const dynamicRemarkSections = remarkSections(
    entry,
    options,
    fragments,
    targeted.byModifier,
    references,
  );
  introductorySections(entry, options, fragments, references);
  modifierSections(entry, options, fragments, targeted.byModifier, references);
  memberSections(entry, fragments, references);
  structureSections(entry, options, fragments);
  declarationSections(entry, fragments, references);
  trailingSections(entry, options, fragments);
  const defaultSectionKeys = new Set<string>(DEFAULT_SECTION_ORDER);
  const order = options.sectionOrder ?? [
    ...DEFAULT_SECTION_ORDER,
    ...dynamicRemarkSections.filter((key) => !defaultSectionKeys.has(key)),
  ];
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
  const projection = {
    includePrivate: options.includePrivate,
    includeInternal: options.includeInternal,
    lookupFor: options.lookupFor,
    literalText: projectionLiteral,
  } satisfies Parameters<typeof projectPublicSnapshot>[1];
  const projected = options.includePrivate
    ? resolveSnapshotProseLinks(entries, projection)
    : projectPublicSnapshot(entries, projection);
  const baseHref = options.baseHref ?? "/";
  const references = context ?? { baseHref, extension: ".md" };
  const visibleEntries = options.includeInternal
    ? projected
    : projected.filter((entry) => entry.visibility !== "internal");
  const lines = [`# ${options.title ?? "CSS API reference"}`, ""];
  if (options.intro) lines.push(safeMarkdownBlock(options.intro), "");
  for (const group of groupEntries(visibleEntries, options.groups)) {
    lines.push(
      `## ${group.label}`,
      "",
      ...table(
        ["Name", "Class", "Summary"],
        group.entries.map((e) => [
          `[${e.name}](${baseHref}${resolveEntryDestination(e, references.destinations)}.md)`,
          `\`${e.className}\``,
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
