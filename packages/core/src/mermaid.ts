/**
 * Render an authored `@structure` tree ({@link StructureNode}[]) as a Mermaid flowchart, so an emitter
 * can show a component's HTML shape as a diagram. Output-agnostic: it returns Mermaid source; the host
 * decides how to render it (a Mermaid code fence, a live renderer, …).
 *
 * The diagram is *structured* — every node is classified and shaped by what it is, and cardinality
 * rides the edge (ER-style) rather than the label:
 *
 * - **root** (`:::cssdoc-root`, rectangle) — the record's own base element.
 * - **part** (`:::cssdoc-part`, rounded) — a sub-element selector like `.title` / `.item.-selected`.
 * - **slot** (`:::cssdoc-slot`, parallelogram) — a `slot` / `slot[name="x"]` content region, shown as
 *   ‹content› / ‹content: x›.
 * - **component** (`:::cssdoc-component`, stadium) — a child that is *itself* a documented record
 *   (resolved via {@link MermaidOptions.resolveComponent}); labelled by component name and linked to
 *   its page when an href is known.
 *
 * Edges carry cardinality from the child's {@link StructureNode.cardinality}: required `-->`, optional
 * `-.->|0..1|` (dashed), and every other cardinality (`many`, `one-or-more`, a bounded `max-<n>`, or
 * `one-or-more-max-<n>`) a solid `-->` labelled with its range (`0..n`, `1..n`, `0..<n>`, `1..<n>`). The
 * four `classDef`s give a readable standalone default; a host can restyle by targeting the class names
 * (e.g. a VitePress theme mapping them to `--vp-c-*`).
 *
 * A node with {@link StructureNode.variants} (a nested `@variant` group) renders as an unlabelled
 * subgraph boundary containing one labelled subgraph per alternative — the same "choose one" device
 * {@link toMermaidVariants} uses for a whole-tree alternation, just local to one child position.
 *
 * @module
 */
import {
  CSS_CLASS_REFERENCE,
  CSSDOC_SHORTHAND_REFERENCE,
  CSSDOC_STRUCTURE_RECORD_KIND,
  CSSDOC_STRUCTURE_SLOT_FULL,
  CSSDOC_TYPED_REFERENCE,
  AT_CHAR,
  DOT_CHAR,
  POUND_CHAR,
} from "@cssdoc/regex";

import { cardinalityIsDashed, cardinalityToken } from "./cardinality.ts";
import type { StructureNode } from "./model.ts";

/** Reuses the shared typed record-reference pattern. */
const TYPED: typeof CSSDOC_TYPED_REFERENCE = CSSDOC_TYPED_REFERENCE;
/** Reuses the shared shorthand record-reference pattern. */
const SHORTHAND: typeof CSSDOC_SHORTHAND_REFERENCE = CSSDOC_SHORTHAND_REFERENCE;
/** Reuses the shared structure-reference kind pattern. */
const STRUCTURE_REF_KIND: RegExp = CSSDOC_STRUCTURE_RECORD_KIND;
/** Reuses the shared full slot-selector pattern. */
const SLOT_NODE: typeof CSSDOC_STRUCTURE_SLOT_FULL = CSSDOC_STRUCTURE_SLOT_FULL;

/** Resolve a bare class name (no leading dot) to the sibling component it is the base class of. */
type ResolveStructureComponent = (className: string) => { name: string; href?: string } | undefined;

/** Options for {@link toMermaid}. */
export interface MermaidOptions {
  /** Flowchart orientation (default `"TD"`, top-down). */
  direction?: "TD" | "LR";
  /**
   * The current record's base class, no leading dot (e.g. `alert`). Its top-level node renders as the
   * diagram root; a descendant that references the same class stays a part, never a sibling component.
   */
  self?: string;
  /**
   * Classify a bare class as a *sibling component* — a child that is itself a documented record. Such
   * nodes get the stadium shape, are labelled by component name, and (when an `href` is returned) link
   * to that component's page. Absent → every non-slot, non-root node is a plain part.
   */
  resolveComponent?: ResolveStructureComponent;
}

/** Lists the Mermaid classes used for roots, parts, slots, and components. */
type NodeClass = "cssdoc-root" | "cssdoc-part" | "cssdoc-slot" | "cssdoc-component";

/** The child edge for a cardinality (dashed for `:optional`; a solid, count-labelled arrow otherwise). */
function edgeFor(cardinality: StructureNode["cardinality"]): string {
  if (!cardinality) return "-->";
  if (cardinalityIsDashed(cardinality)) return "-.->|0..1|";
  return `-->|${cardinalityToken(cardinality)}|`;
}

/** Wrap a node's label in the shape mermaid draws for its class. */
const SHAPE: Record<NodeClass, (id: string, label: string) => string> = {
  "cssdoc-root": (id, l) => `${id}["${l}"]`,
  "cssdoc-part": (id, l) => `${id}("${l}")`,
  "cssdoc-slot": (id, l) => `${id}[/"${l}"/]`,
  "cssdoc-component": (id, l) => `${id}(["${l}"])`,
};

/** The classDef palette — a readable standalone default; hosts restyle by class name. */
const CLASS_DEFS = [
  "classDef cssdoc-root fill:#eef2ff,stroke:#6366f1,color:#1e1b4b;",
  "classDef cssdoc-part fill:#f8fafc,stroke:#94a3b8,color:#0f172a;",
  "classDef cssdoc-slot fill:#f0fdf4,stroke:#4ade80,color:#14532d;",
  "classDef cssdoc-component fill:#fff7ed,stroke:#fb923c,color:#7c2d12;",
];

/** Every bare class in a selector, e.g. a comma-separated alternation list `.a, .b` → `["a", "b"]`. */
const allClasses = (selector: string): string[] => {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const CLASS = new RegExp(CSS_CLASS_REFERENCE, "gu") as typeof CSS_CLASS_REFERENCE;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  return [...selector.matchAll(CLASS)].map((m) => m[1]);
};

/**
 * Parse the typed or shorthand record reference stored in a structure selector.
 *
 * @param selector - Structure node selector.
 * @returns Its record identity and optional profile, or undefined for a non-record selector.
 */
export const parseStructureRecordRef = (
  selector: string,
):
  | {
      /** Explicit record kind, with `name` normalized to `component`. */
      kind?: string;
      /** Referenced record name, including any dotted member path. */
      name: string;
      /** Authored profile or cardinality suffix. */
      profile?: string;
      /** Whether the reference is restricted to its parent. */
      private?: boolean;
    }
  | undefined => {
  if (!selector.startsWith(AT_CHAR)) return undefined;
  const raw = selector.slice(1).trim();
  if (!raw) return undefined;

  const typed = TYPED.exec(raw);
  if (typed?.groups.kind && typed.groups.identifier) {
    return {
      kind: typed.groups.kind === "name" ? "component" : typed.groups.kind,
      name: typed.groups.identifier,
      profile: typed.groups.profile,
      private: Boolean(typed.groups.restricted),
    };
  }

  const shorthand = SHORTHAND.exec(raw);
  if (!shorthand?.groups.identifier) return undefined;
  if (STRUCTURE_REF_KIND.test(shorthand.groups.identifier)) return undefined;
  return {
    name: shorthand.groups.identifier,
    profile: shorthand.groups.profile,
    private: Boolean(shorthand.groups.restricted),
  };
};

/** Strip a leading `.` or `#` so a co-located selector can be passed to a component resolver. */
const colocNormalize = (sel: string): string =>
  sel.startsWith(DOT_CHAR) || sel.startsWith(POUND_CHAR) ? sel.slice(1) : sel;

/** Escape a label for a quoted Mermaid node body. */
const esc = (text: string): string => {
  const QUOTE: RegExp = /"/gu;
  return text.replaceAll(QUOTE, "&quot;");
};

/** Stores a structure node's Mermaid class, label, and optional link. */
interface Classified {
  klass: NodeClass;
  label: string;
  /** A sibling component's page, when resolved — emitted as a `click` link. */
  href?: string;
}

/** Classifies resolved sibling classes as linked component nodes. */
function resolvedClasses(node: StructureNode, options: MermaidOptions): Classified | undefined {
  const primary = allClasses(node.selector).filter((c) => c !== options.self);
  const resolved = primary
    .map((c) => options.resolveComponent?.(c))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  if (resolved.length === 0) return undefined;
  return {
    klass: "cssdoc-component",
    label: resolved.map((c) => c.name).join(" | "),
    href: resolved.length === 1 ? resolved[0].href : undefined,
  };
}

/** Builds the label for a structure tree's root node. */
function classifyRoot(node: StructureNode, options: MermaidOptions): Classified {
  const card = node.cardinality ? ` (${cardinalityToken(node.cardinality)})` : "";
  const colocSuffix = node.colocated
    ? ` + ${options.resolveComponent?.(colocNormalize(node.colocated))?.name ?? node.colocated}`
    : "";
  return { klass: "cssdoc-root", label: `${node.selector}${colocSuffix}${card}` };
}

/** Recognizes and labels a slot selector as a slot node. */
function classifySlot(node: StructureNode): Classified | undefined {
  const slot = SLOT_NODE.exec(node.selector);
  if (!slot) return undefined;
  const { name } = slot.groups;
  return { klass: "cssdoc-slot", label: name ? `‹content: ${name}›` : "‹content›" };
}

/** Resolves a component record reference for Mermaid display. */
function classifyComponentReference(
  node: StructureNode,
  options: MermaidOptions,
): Classified | undefined {
  const ref = parseStructureRecordRef(node.selector);
  if (!ref || (ref.kind && ref.kind !== "component")) return undefined;
  const component = options.resolveComponent?.(ref.name);
  const base = component?.name ?? ref.name;
  const label = ref.profile ? `${base}:${ref.profile}` : base;
  return { klass: "cssdoc-component", label, href: component?.href };
}

/** Classifies a co-located component selector and its optional link. */
function classifyColocated(node: StructureNode, options: MermaidOptions): Classified | undefined {
  if (node.colocated) {
    const component = options.resolveComponent?.(colocNormalize(node.colocated));
    const label = `${node.selector} + ${component?.name ?? node.colocated}`;
    return { klass: "cssdoc-component", label, href: component?.href };
  }
  return undefined;
}

/** Selects component or part classification for a non-root node. */
function classifyNonRoot(node: StructureNode, options: MermaidOptions): Classified {
  return (
    classifyComponentReference(node, options) ??
    classifyColocated(node, options) ??
    resolvedClasses(node, options) ?? { klass: "cssdoc-part", label: node.selector }
  );
}

/** Classify one node: slot → root → sibling component → plain part. */
function classify(node: StructureNode, isRoot: boolean, options: MermaidOptions): Classified {
  const slot = classifySlot(node);
  if (slot) return slot;
  // A root has no incoming edge to carry its cardinality, so it rides the label instead.
  const classified = isRoot ? classifyRoot(node, options) : classifyNonRoot(node, options);
  return node.name ? { ...classified, label: `${node.name} (${classified.label})` } : classified;
}

/**
 * Convert a structure tree to a Mermaid `flowchart` definition. Each node gets a stable id (`n0`, `n1`,
 * …) in depth-first order; a parent connects to each child with an edge carrying the child's
 * cardinality. Nodes are shaped + classed by kind; sibling components with an href
 * get a `click` link.
 * * `@scope` boundary nodes (where {@link StructureNode.scope} is set) are rendered as labelled Mermaid
 * `subgraph` blocks wrapping their children; the scope prelude (e.g. `(.component)`) is the label.
 *
 * @param roots - Top-level {@link StructureNode}s (an authored `@structure`).
 * @param options - {@link MermaidOptions}.
 * @returns Mermaid source, or an empty string when there are no nodes.
 *
 * @example
 * ```ts
 * toMermaid([{ selector: ".tabs", children: [{ selector: ".panel", cardinality: "many", children: [] }] }]);
 * // flowchart TD
 * //   n0[".tabs"]:::cssdoc-root
 * //   n1(".panel"):::cssdoc-part
 * //   n0 -->|0..n| n1
 * //   classDef cssdoc-root …
 * ```
 */
export function toMermaid(roots: StructureNode[], options: MermaidOptions = {}): string {
  if (roots.length === 0) return "";
  return renderFlowchart(renderTrees([{ roots }], options), options);
}

/**
 * Convert a component's alternative {@link StructureVariant}s (from top-level `@variant` blocks) to a
 * single Mermaid flowchart — one labelled `subgraph` per variant (reusing the same mechanism `@scope`
 * boundary nodes use), read top-to-bottom as "pick one of these". An unlabelled variant is titled
 * "Variant N" (1-based, in authored order).
 *
 * @param variants - The component's {@link StructureVariant}s.
 * @param options - {@link MermaidOptions}.
 * @returns Mermaid source, or an empty string when there are no variants with nodes.
 */
export function toMermaidVariants(
  variants: ReadonlyArray<{ name?: string; nodes: StructureNode[] }>,
  options: MermaidOptions = {},
): string {
  const groups = variants
    .filter((v) => v.nodes.length)
    .map((v, i) => ({ roots: v.nodes, label: v.name ?? `Variant ${i + 1}` }));
  if (groups.length === 0) return "";
  return renderFlowchart(renderTrees(groups, options), options);
}

/** Assembles a flowchart from the shared node rendering. */
function renderFlowchart(
  { nodes, edges, links }: Pick<MermaidRenderState, "nodes" | "edges" | "links">,
  options: MermaidOptions,
): string {
  return [
    `flowchart ${options.direction ?? "TD"}`,
    ...nodes,
    ...edges,
    ...links,
    ...CLASS_DEFS.map((d) => `  ${d}`),
  ].join("\n");
}

/** Shared node/edge/link rendering for {@link toMermaid} and {@link toMermaidVariants}. */
interface MermaidRenderState {
  nodes: string[];
  edges: string[];
  links: string[];
  counter: number;
}

/** Allocates a stable identifier for a node or subgraph. */
function nextMermaidId(state: MermaidRenderState, kind: "node" | "subgraph"): string {
  return `${kind === "node" ? "n" : "sg"}${state.counter++}`;
}

/** Renders a scope boundary as a labeled subgraph containing its children. */
function renderScopeNode(
  node: StructureNode,
  scope: string,
  state: MermaidRenderState,
  options: MermaidOptions,
): string {
  const id = nextMermaidId(state, "subgraph");
  state.nodes.push(`  subgraph ${id} ["@scope ${esc(scope)}"]`);
  for (const child of node.children) renderStructureNode(child, false, state, options);
  state.nodes.push("  end");
  return id;
}

/** Renders nested structure variants inside a choose-one subgraph. */
function renderVariantNode(
  variants: NonNullable<StructureNode["variants"]>,
  state: MermaidRenderState,
  options: MermaidOptions,
): string {
  const id = nextMermaidId(state, "subgraph");
  state.nodes.push(`  subgraph ${id}`);
  for (const [index, variant] of variants.entries()) {
    const variantId = nextMermaidId(state, "subgraph");
    state.nodes.push(`  subgraph ${variantId} ["${esc(variant.name ?? `Variant ${index + 1}`)}"]`);
    for (const root of variant.nodes) renderStructureNode(root, true, state, options);
    state.nodes.push("  end");
  }
  state.nodes.push("  end");
  return id;
}

/** Renders a classified structure node and its child edges. */
function renderStructureLeaf(
  node: StructureNode,
  isRoot: boolean,
  state: MermaidRenderState,
  options: MermaidOptions,
): string {
  const id = nextMermaidId(state, "node");
  const { klass, label, href } = classify(node, isRoot, options);
  const shown = node.description ? `${label} — ${node.description}` : label;
  state.nodes.push(`  ${SHAPE[klass](id, esc(shown))}:::${klass}`);
  if (href) state.links.push(`  click ${id} "${href}"`);
  for (const child of node.children) {
    const childId = renderStructureNode(child, false, state, options);
    state.edges.push(`  ${id} ${edgeFor(child.cardinality)} ${childId}`);
  }
  return id;
}

/** Dispatches structure nodes to scope, variant, or leaf rendering. */
function renderStructureNode(
  node: StructureNode,
  isRoot: boolean,
  state: MermaidRenderState,
  options: MermaidOptions,
): string {
  if (node.scope !== undefined) return renderScopeNode(node, node.scope, state, options);
  if (node.variants !== undefined) return renderVariantNode(node.variants, state, options);
  return renderStructureLeaf(node, isRoot, state, options);
}

/** Renders an unlabeled root group or a labeled variant subgraph. */
function renderTreeGroup(
  group: { roots: StructureNode[]; label?: string },
  state: MermaidRenderState,
  options: MermaidOptions,
): void {
  if (group.label === undefined) {
    for (const root of group.roots) renderStructureNode(root, true, state, options);
    return;
  }
  const id = nextMermaidId(state, "subgraph");
  state.nodes.push(`  subgraph ${id} ["${esc(group.label)}"]`);
  for (const root of group.roots) renderStructureNode(root, true, state, options);
  state.nodes.push("  end");
}

/** Renders multiple structure groups into shared node, edge, and link arrays. */
function renderTrees(
  groups: ReadonlyArray<{ roots: StructureNode[]; label?: string }>,
  options: MermaidOptions,
): { nodes: string[]; edges: string[]; links: string[] } {
  const state: MermaidRenderState = { nodes: [], edges: [], links: [], counter: 0 };
  for (const group of groups) renderTreeGroup(group, state, options);
  return { nodes: state.nodes, edges: state.edges, links: state.links };
}
