import { AT_CHAR, BRACE_OPEN_CHAR, type NamedRegExp } from "@cssdoc/regex";
import type { AtRule, ChildNode, Rule } from "postcss";

import {
  cardinalityFromMatch,
  splitTrailingCardinality,
  STRUCTURE_CARDINALITY,
} from "./cardinality.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { requiredCapture } from "./grammar-captures.ts";
import type { CssParse, StructureNode, StructureVariant } from "./model.ts";

/** Matches standalone carriage returns and line feeds. */
const LINE_ENDING: RegExp = /\r(?!\n)|\n/u;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Detects selector punctuation before structure CSS. */
const SELECTOR_START: RegExp = /^\s*[.#:[*&>+~]/u;
/** Validates a bare structure reference. */
const STRUCTURE_REF: RegExp = /^[A-Za-z][\w\-]*(?:\.[\w-]+)*$/u;
/** Parses a profile introduced by a colon. */
const STRUCTURE_REF_PROFILE = /^:\s*(?<profile>[\w-]+)$/u as NamedRegExp<
  LocalCaptureNames["grammar-structure.STRUCTURE_REF_PROFILE"]
>;
/** Parses a typed structure reference and optional profile. */
const STRUCTURE_REF_TYPED =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::(?<profile>[\w-]+))?$/u as NamedRegExp<
    LocalCaptureNames["grammar-structure.STRUCTURE_REF_TYPED"]
  >;
/** Parses a custom-media structure profile. */
const STRUCTURE_REF_CUSTOM_MEDIA = /^\(\s*(?<profile>--[\w-]+)\s*\)$/u as NamedRegExp<
  LocalCaptureNames["grammar-structure.STRUCTURE_REF_CUSTOM_MEDIA"]
>;
/** Parses a typed structure reference with a custom-media profile. */
const STRUCTURE_REF_TYPED_CUSTOM_MEDIA =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)$/u as NamedRegExp<
    LocalCaptureNames["grammar-structure.STRUCTURE_REF_TYPED_CUSTOM_MEDIA"]
  >;
/** Parses a structure member name and optional metadata. */
const STRUCTURE_MEMBER =
  /^(?<name>[\w-]+)(?::(?<profile>[\w-]+))?(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    LocalCaptureNames["grammar-structure.STRUCTURE_MEMBER"]
  >;
/** Parses the typed form of a structure record reference. */
const TYPED =
  /^(?:component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::[\w-]+)?(?:\s+restricted)?$/u as NamedRegExp<
    LocalCaptureNames["grammar-structure.TYPED"]
  >;
/** Parses the shorthand form of a structure record reference. */
const SHORTHAND =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::[\w-]+)?(?:\s+restricted)?$/u as NamedRegExp<
    LocalCaptureNames["grammar-structure.SHORTHAND"]
  >;
/** Matches the co-location selector marker. */
const COLOC = /:is\((?<selector>[^,)]+)\)/u as NamedRegExp<
  LocalCaptureNames["grammar-structure.COLOC"]
>;

/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Splits comment text on supported line endings. */
function splitCommentLines(raw: string): string[] {
  return raw.split(LINE_ENDING);
}

/**
 * Peel an optional leading prose description off a `@structure` body. The nested CSS begins at the
 * first line that opens a rule (contains `{`); any prose before it is the description. If the body
 * begins with a selector — including a multi-line selector like `.a,\n.b {` — there is no description
 * and the whole body is CSS.
 *
 * @param raw - The `@structure` body (description and/or nested CSS).
 * @returns The split `description` (when present) and the `css` to parse.
 */
export function splitStructureBody(raw: string): { description?: string; css: string } {
  const lines = splitCommentLines(raw);
  const braceLine = lines.findIndex((l) => l.includes(BRACE_OPEN_CHAR));
  if (braceLine <= 0) return { css: raw }; // no rule, or the first line already opens one
  const lead = lines.slice(0, braceLine);
  // A lead that itself begins a selector is part of a multi-line selector, not a description.

  if (SELECTOR_START.test(lead[0])) return { css: raw };
  const description = lead.join("\n").trim();
  return description ? { description, css: lines.slice(braceLine).join("\n") } : { css: raw };
}

/**
 * Parse a `@structure` body — nested CSS (brace-delimited rules) — into a {@link StructureNode} tree.
 * Each rule's selector becomes a node; nested rules become its children. Because a node is a real
 * compound selector, `:has()` (contains), `:is()` / selector-lists (one-of), and `:not()` (not) express
 * relationships natively. Leaf nodes are written as empty rules (`.tab {}`). A malformed body parses to
 * an empty tree rather than throwing.
 *
 * @example
 * ```
 * .tabs {
 *   .list { .tab {} }
 *   .panel {}
 * }
 * ```
 *
 * @param raw - The nested-CSS structure body.
 * @param parse - The CSS parser to build the tree with (the same one `parseCssDocs` uses, or a dialect
 *   parser). Injected so this module carries no runtime CSS-parser dependency; without it the tree is empty.
 */
// A trailing pseudo marks a child's cardinality: `:optional`/`:opt` (0..1), `:many` (0..n),
// `:one-or-more`/`:more` (1..n), a bare `:max-<n>` (0..n, capped), or a chained
// `:one-or-more:max-<n>`/`:more:max-<n>` (1..n, capped). No marker means the child is present
// (required) when the component is used. A pseudo, not a `/* … *\/` comment, because `@structure`
// lives inside a doc comment where a nested comment would close it early — an unknown pseudo-class is
// valid selector syntax, and it's stripped from the stored selector here.
/** Lists typed record kinds accepted in structure references. */
const STRUCTURE_REF_KINDS = new Set(["component", "name", "utility", "rule", "declaration"]);

/** Stores a normalized at-rule selector and optional cardinality. */
type StructureAtRuleReference = {
  selector: string;
  cardinality?: NonNullable<StructureNode["cardinality"]>;
};

/** Creates a normalized structure at-rule reference. */
function structureAtRuleReference(
  selector: string,
  cardinality: StructureAtRuleReference["cardinality"],
): StructureAtRuleReference {
  return { selector, cardinality };
}

/** Parses a typed at-rule reference from its parameters. */
function typedStructureReferenceSelector(name: string, params: string): string | undefined {
  const typedMedia = STRUCTURE_REF_TYPED_CUSTOM_MEDIA.exec(params);
  if (typedMedia) {
    return `@${name} ${requiredCapture(typedMedia.groups.identifier)} (${requiredCapture(typedMedia.groups.profile)})`;
  }
  const typed = STRUCTURE_REF_TYPED.exec(params);
  if (!typed) return undefined;
  return `@${name} ${requiredCapture(typed.groups.identifier)}${typed.groups.profile ? `:${typed.groups.profile}` : ""}`;
}

/** Normalizes a qualified structure at-rule reference. */
function qualifiedStructureAtRuleRef(
  name: string,
  params: string,
  cardinality: StructureAtRuleReference["cardinality"],
): StructureAtRuleReference | undefined {
  if (params.trim()) return undefined;
  const [record, profile] = name.split(":", 2);
  if (!STRUCTURE_REF.test(record) || !profile || !STRUCTURE_REF.test(profile)) return undefined;
  return structureAtRuleReference(`@${record}:${profile}`, cardinality);
}

/** Normalizes an unqualified structure at-rule reference. */
function unqualifiedStructureAtRuleRef(
  name: string,
  params: string,
  cardinality: StructureAtRuleReference["cardinality"],
): StructureAtRuleReference | undefined {
  if (!STRUCTURE_REF.test(name)) return undefined;
  if (STRUCTURE_REF_KINDS.has(name)) {
    const selector = typedStructureReferenceSelector(name, params);
    return selector === undefined ? undefined : structureAtRuleReference(selector, cardinality);
  }
  if (!params) return structureAtRuleReference(`@${name}`, cardinality);
  const customMedia = STRUCTURE_REF_CUSTOM_MEDIA.exec(params);
  if (customMedia) {
    return structureAtRuleReference(
      `@${name} (${requiredCapture(customMedia.groups.profile)})`,
      cardinality,
    );
  }
  const profile = STRUCTURE_REF_PROFILE.exec(params);
  if (!profile) return undefined;
  return structureAtRuleReference(
    `@${name}:${requiredCapture(profile.groups.profile)}`,
    cardinality,
  );
}

/** Parses and normalizes a structure at-rule reference and cardinality. */
function normalizeStructureAtRuleRef(
  name: string,
  params: string,
): StructureAtRuleReference | undefined {
  if (name === "member") return undefined;
  const cardSplit = splitTrailingCardinality(params);
  return name.includes(":")
    ? qualifiedStructureAtRuleRef(name, cardSplit.params, cardSplit.cardinality)
    : unqualifiedStructureAtRuleRef(name, cardSplit.params, cardSplit.cardinality);
}

/** Resolves a member reference relative to its parent component. */
function resolveStructureMemberRef(
  params: string,
  currentParent: string | undefined,
): { selector: string; cardinality?: NonNullable<StructureNode["cardinality"]> } | undefined {
  if (!currentParent) return undefined;

  const cardSplit = splitTrailingCardinality(params);
  const m = STRUCTURE_MEMBER.exec(cardSplit.params.trim());
  if (!m) return undefined;
  const name = requiredCapture(m.groups.name);
  const { profile } = m.groups;
  const restricted = Boolean(m.groups.restricted);
  return {
    selector: `@component ${currentParent}.${name}${profile ? `:${profile}` : ""}${restricted ? " restricted" : ""}`,
    cardinality: cardSplit.cardinality,
  };
}

/** Extracts a component name from a typed structure selector. */
function structureReferenceComponentName(selector: string): string | undefined {
  if (!selector.startsWith(AT_CHAR)) return undefined;

  const raw = selector.slice(1).trim();
  const typed = TYPED.exec(raw);
  if (typed) return requiredCapture(typed.groups.identifier);
  const shorthand = SHORTHAND.exec(raw);
  if (!shorthand || STRUCTURE_REF_KINDS.has(requiredCapture(shorthand.groups.identifier))) {
    return undefined;
  }
  return requiredCapture(shorthand.groups.identifier);
}

/** Build a {@link StructureNode} tree from one already-parsed level of a `@structure` body. */
function buildStructureNodes(nodes: readonly ChildNode[], currentParent?: string): StructureNode[] {
  const out: StructureNode[] = [];
  for (let index = 0; index < nodes.length;) {
    const step = buildStructureNodeAt(nodes, index, currentParent);
    if (step.node) out.push(step.node);
    index = step.nextIndex;
  }
  return out;
}

/** Builds the structure node at an index and returns the next index. */
function buildStructureNodeAt(
  nodes: readonly ChildNode[],
  index: number,
  currentParent: string | undefined,
): { node: StructureNode | undefined; nextIndex: number } {
  const rule = nodes[index];
  if (rule.type === "atrule" && rule.name === "variant") {
    const run = collectStructureVariantRun(nodes, index, currentParent);
    return { node: run.node, nextIndex: run.nextIndex };
  }
  if (rule.type === "atrule") {
    return { node: buildStructureAtRuleNode(rule, currentParent), nextIndex: index + 1 };
  }
  if (rule.type === "rule") {
    return { node: buildStructureRuleNode(rule, currentParent), nextIndex: index + 1 };
  }
  return { node: undefined, nextIndex: index + 1 };
}

/** Collects adjacent variants into one structure child. */
function collectStructureVariantRun(
  nodes: readonly ChildNode[],
  start: number,
  currentParent: string | undefined,
): { node: StructureNode; nextIndex: number } {
  // Adjacent variants fill one child position; the first nonvariant remains unconsumed.
  const variants: StructureVariant[] = [];
  let nextIndex = start;
  for (; nextIndex < nodes.length; nextIndex++) {
    const next = nodes[nextIndex];
    if (next.type !== "atrule" || next.name !== "variant") break;
    variants.push({
      name: next.params.trim() || undefined,
      nodes: buildStructureNodes(next.nodes ?? [], currentParent),
    });
  }
  return { node: { selector: "", variants, children: [] }, nextIndex };
}

/** Builds a structure node from an at-rule and its children. */
function buildStructureAtRuleNode(
  rule: AtRule,
  currentParent: string | undefined,
): StructureNode | undefined {
  if (rule.name === "scope") {
    return {
      selector: "",
      scope: rule.params.trim(),
      children: buildStructureNodes(rule.nodes ?? [], currentParent),
    };
  }
  const resolved =
    rule.name === "member"
      ? resolveStructureMemberRef(rule.params, currentParent)
      : normalizeStructureAtRuleRef(rule.name, rule.params);
  if (!resolved) return undefined;
  const nextParent = structureReferenceComponentName(resolved.selector) ?? currentParent;
  return {
    selector: resolved.selector,
    cardinality: resolved.cardinality,
    children: buildStructureNodes(rule.nodes ?? [], nextParent),
  };
}

/** Builds a structure node from a CSS rule selector. */
function buildStructureRuleNode(rule: Rule, currentParent: string | undefined): StructureNode {
  // A single-class :is() marks co-location rather than another structural child.
  const rawSel = rule.selector.trim();
  const coloc = COLOC.exec(rawSel);
  const withoutColoc = coloc ? rawSel.replace(COLOC, "").trim() : rawSel;
  const card = STRUCTURE_CARDINALITY.exec(withoutColoc);
  const node: StructureNode = {
    selector: card ? withoutColoc.slice(0, card.index).trim() : withoutColoc,
    children: buildStructureNodes(rule.nodes ?? [], currentParent),
  };
  if (card?.groups) node.cardinality = cardinalityFromMatch(card.groups);
  if (coloc) node.colocated = requiredCapture(coloc.groups.selector).trim();
  return node;
}

/** Parse a structure body into nodes; return an empty array without a parser or for malformed input. */
export function parseStructure(
  raw: string,
  parse?: CssParse,
  ownerRecordName?: string,
): StructureNode[] {
  if (!parse) return []; // no parser injected → no tree (the grammar module stays parser-free)
  try {
    return buildStructureNodes(parse(raw).nodes, ownerRecordName);
  } catch {
    return []; // malformed structure → empty, never throws
  }
}

/**
 * Split a `@structure` body into alternative {@link StructureVariant}s when it has one or more
 * top-level `@variant <name>? { … }` blocks — an author saying "pick one of these DOM shapes" (e.g. a
 * `<label>` wrapping a control vs. a `<label for>` + a sibling control), as opposed to `parseStructure`'s
 * default of "these roots all coexist". A bare (non-`@variant`) run of top-level nodes becomes an
 * unnamed variant in place. This only handles the top level (the whole tree alternates); a `@variant`
 * nested deeper is a local choice at one child position, handled during tree construction and stored
 * on that node's {@link StructureNode.variants}.
 *
 * @returns `undefined` when the body has no top-level `@variant` block (the common case).
 */
export function parseStructureVariants(
  raw: string,
  parse?: CssParse,
  ownerRecordName?: string,
): StructureVariant[] | undefined {
  if (!parse) return undefined;
  let topNodes: readonly ChildNode[];
  try {
    topNodes = parse(raw).nodes;
  } catch {
    return undefined; // malformed structure → no variants, parseStructure will also empty out
  }
  if (!topNodes.some((n) => n.type === "atrule" && n.name === "variant")) return undefined;

  const variants: StructureVariant[] = [];
  let bareRun: ChildNode[] = [];
  const flushBareRun = (): void => {
    if (bareRun.length > 0) variants.push({ nodes: buildStructureNodes(bareRun, ownerRecordName) });
    bareRun = [];
  };
  for (const node of topNodes) {
    if (node.type === "atrule" && node.name === "variant") {
      flushBareRun();
      variants.push({
        name: node.params.trim() || undefined,
        nodes: buildStructureNodes(node.nodes ?? [], ownerRecordName),
      });
      continue;
    }
    bareRun.push(node);
  }
  flushBareRun();
  return variants;
}
