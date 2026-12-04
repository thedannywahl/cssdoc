import {
  cardinalityToken,
  parseStructureRecordRef,
  toMermaid,
  toMermaidVariants,
  type CssDocEntry,
  type StructureNode,
} from "@cssdoc/core";
import {
  CSS_CLASS_REFERENCE,
  DOT_CHAR,
  CSSDOC_CARDINALITY_KEYWORDS,
  CSSDOC_STRUCTURE_SLOT_FULL,
} from "@cssdoc/regex";

import { fencedBlock } from "./fence.ts";
import { escProse, safeMarkdownBlock } from "./prose.ts";

interface StructureOptions {
  resolveComponent?: (className: string) => { name: string; href: string } | undefined;
  members?: ReadonlyArray<{ name: string; href?: string }>;
  structureView?: "text" | "diagram" | "both";
  structureVariantView?: "diagram" | "sections";
}

type ComponentResolver =
  | ((className: string) => { name: string; href: string } | undefined)
  | undefined;

/** Match a `slot` / `slot[name="x"]` structure node (a light-DOM content region → the default/named slot). */
const SLOT_NODE: typeof CSSDOC_STRUCTURE_SLOT_FULL = CSSDOC_STRUCTURE_SLOT_FULL;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches class references while scanning structure selectors. */
const CLASS_REFERENCE = new RegExp(CSS_CLASS_REFERENCE, "gu") as typeof CSS_CLASS_REFERENCE;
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
  resolveComponent?: ComponentResolver,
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
  resolveComponent?: ComponentResolver,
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
  resolveComponent?: ComponentResolver,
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

/** Renders structure views and returns resolved child components. */
function renderStructureContent(
  entry: CssDocEntry,
  options: StructureOptions,
  fragments: Record<string, string[]>,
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
  resolveComponent: StructureOptions["resolveComponent"],
): Array<{ name: string; href: string }> {
  if (!resolveComponent) return [];
  const groups = variants?.length
    ? variants.map((variant) => variant.nodes)
    : [normalizedStructure];
  return subcomponentsOf(groups, self, resolveComponent);
}

/** Renders structure content and its combined subcomponent section. */
export function structureSections(
  entry: CssDocEntry,
  options: StructureOptions,
  fragments: Record<string, string[]>,
): void {
  // Structural children and declared sibling members both populate the Subcomponents section.
  const structuralSubs = renderStructureContent(entry, options, fragments);
  subcomponentSection(structuralSubs, options, fragments);
}

/** Merges structural and declared members into a sorted link list. */
function subcomponentSection(
  structuralSubs: Array<{ name: string; href: string }>,
  options: StructureOptions,
  fragments: Record<string, string[]>,
): void {
  const membersByName = new Map<string, { name: string; href?: string }>(
    structuralSubs.map((s) => [s.name, s]),
  );
  for (const m of options.members ?? []) membersByName.set(m.name, m);
  if (membersByName.size > 0) {
    fragments.subcomponents.push("## Subcomponents", "");
    for (const s of [...membersByName.values()].toSorted((a, b) => a.name.localeCompare(b.name))) {
      fragments.subcomponents.push(
        s.href ? `- [${escProse(s.name)}](${s.href})` : `- ${escProse(s.name)}`,
      );
    }
    fragments.subcomponents.push("");
  }
}

/** Selects single-tree or variant rendering based on options. */
function renderStructureViews(
  variants: CssDocEntry["structureVariants"],
  normalizedStructure: StructureNode[],
  self: string,
  view: NonNullable<StructureOptions["structureView"]>,
  options: StructureOptions,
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
  view: NonNullable<StructureOptions["structureView"]>,
  options: StructureOptions,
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
  view: NonNullable<StructureOptions["structureView"]>,
  options: StructureOptions,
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
  view: NonNullable<StructureOptions["structureView"]>,
  options: StructureOptions,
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
