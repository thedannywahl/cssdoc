import { generate, ident, parse, type CssNode } from "css-tree";
import type { ChildNode, Rule } from "postcss";

import type { InlineCommentMode } from "../configuration.ts";
import type { ParsedDoc } from "../grammar.ts";
import type { CssPart, CssPseudoElement, ParseOptions } from "../model.ts";
import type { ModifierMatcher } from "../modifier.ts";
import { resolvePartPseudoSubject } from "../part-pseudo-identity.ts";
import { selectorBranches } from "../selector-classes.ts";
import { identifierKey, selectorKey } from "../selector-normalization.ts";
import type { Collected } from "./collectors.ts";
import { partPseudoSelectors } from "./part-pseudo-selectors.ts";
import { combineDescription } from "./surfaces.ts";

/** Whether a selector subject occurs on the pseudo's own compound. */
function containsPartSubject(selector: string, nodes: readonly CssNode[]): boolean {
  const subject = selectorKey(selector, "part");
  if (subject.status !== "valid") return false;
  const parsed = parse(subject.key, { context: "selector" });
  if (parsed.type !== "Selector") return false;
  const width = parsed.children.size;
  const lastCombinator = nodes.findLastIndex((node) => node.type === "Combinator");
  for (let start = 0; start + width <= nodes.length; start++) {
    if (start + width <= lastCombinator + 1) continue;
    const candidate = nodes
      .slice(start, start + width)
      .map((node) => generate(node))
      .join("");
    const key = selectorKey(candidate, "part");
    if (key.status === "valid" && key.key === subject.key) return true;
  }
  return false;
}

/** Whether a part or one of its suffix modifiers owns this pseudo's compound. */
function ownsPseudo(part: CssPart, nodes: readonly CssNode[], matcher: ModifierMatcher): boolean {
  if (containsPartSubject(part.selector ?? `.${ident.encode(part.name)}`, nodes)) return true;
  if (matcher.convention.structure !== "suffix") return false;
  return (part.modifiers ?? []).some((modifier) =>
    containsPartSubject(modifier.selector ?? matcher.selectorFor(modifier.name), nodes),
  );
}

/** Identifies a native pseudo on its uniquely owning part's compound. */
function branchPseudo(
  branch: Extract<CssNode, { type: "Selector" }>,
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
): { part: CssPart; name: string } | undefined {
  const nodes = branch.children.toArray();
  const index = nodes.findIndex((node) => node.type === "PseudoElementSelector");
  const pseudo = nodes[index];
  if (pseudo?.type !== "PseudoElementSelector" || pseudo.children) return undefined;
  const name = ident.decode(pseudo.name).toLowerCase();
  if (matcher.pseudoElementsIn(`::${name}`).length === 0) return undefined;
  const owners = parts.filter((part) => ownsPseudo(part, nodes.slice(0, index), matcher));
  if (owners.length !== 1) return undefined;
  return { part: owners[0], name };
}

/**
 * Finds CSS rule evidence for native pseudo-elements on uniquely owned parts.
 *
 * @param nodes - Nodes belonging to one record.
 * @param parts - CSS-backed parts of that record.
 * @param matcher - Active selector convention.
 * @param interpolations - Dynamic source ranges to exclude.
 * @param generatedRoot - Whether the record has a generated nesting root.
 * @returns One item per matching selector branch.
 */
export function partPseudoOccurrences(
  nodes: readonly ChildNode[],
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
  interpolations?: ParseOptions["interpolations"],
  generatedRoot = false,
): Array<{ part: CssPart; name: string; rule: Rule }> {
  const occurrences: Array<{ part: CssPart; name: string; rule: Rule }> = [];
  for (const { selector, rule } of partPseudoSelectors(
    nodes,
    interpolations,
    generatedRoot ? ["&"] : undefined,
  )) {
    for (const branch of selectorBranches(selector)) {
      const found = branchPseudo(branch, parts, matcher);
      if (found) occurrences.push({ ...found, rule });
    }
  }
  return occurrences;
}

/** An authored annotation paired with its uniquely identified CSS-backed surface. */
type Annotation = {
  part: CssPart;
  pseudo: CssPseudoElement;
  authored: NonNullable<ParsedDoc["partPseudoElements"]>[number];
};

/** Resolves the final annotation for each existing owner and pseudo identity. */
function annotations(doc: ParsedDoc, parts: readonly CssPart[]): Annotation[] {
  const selected = new Map<CssPseudoElement, Annotation>();
  for (const authored of doc.partPseudoElements ?? []) {
    const resolution = resolvePartPseudoSubject(parts, authored.owner, authored.pseudo);
    if (resolution.status !== "resolved") continue;
    selected.set(resolution.pseudo, { ...resolution, authored });
  }
  return [...selected.values()];
}

/** Applies unambiguous aliases and prose to CSS-derived part pseudo-elements. */
function applyAnnotations(items: readonly Annotation[], inlineMode: InlineCommentMode): void {
  const names = new Map(
    items.map(({ pseudo, authored }) => [
      pseudo,
      JSON.stringify(identifierKey(authored.name ?? pseudo.name, false, false)),
    ]),
  );
  for (const { part, pseudo, authored } of items) {
    const name = names.get(pseudo);
    const conflicts = (part.pseudoElements ?? []).some(
      (other) =>
        other !== pseudo &&
        (names.get(other) ?? JSON.stringify(identifierKey(other.name, false, false))) === name,
    );
    if (conflicts) continue;
    if (authored.name && authored.name !== pseudo.name) {
      pseudo.selector = `::${ident.encode(pseudo.name)}`;
      pseudo.name = authored.name;
    }
    pseudo.description = combineDescription(inlineMode, authored.description, pseudo.description);
    if (!pseudo.description) delete pseudo.description;
  }
}

/** Associates existing parts with native pseudos on their own selector compounds. */
export function collectPartPseudos(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
  nodes: readonly ChildNode[],
  interpolations?: ParseOptions["interpolations"],
  generatedRoot = false,
): void {
  const parts = [...acc.parts.values()];
  for (const { part, name, rule } of partPseudoOccurrences(
    nodes,
    parts,
    matcher,
    interpolations,
    generatedRoot,
  )) {
    part.pseudoElements ??= [];
    if (!part.pseudoElements.some((item) => item.name === name)) {
      const description = acc.partPseudoRuleDescriptions.get(rule);
      part.pseudoElements.push({ name, ...(description ? { description } : {}) });
    }
  }
  applyAnnotations(annotations(doc, parts), inlineMode);
  for (const part of parts) part.pseudoElements?.sort((a, b) => a.name.localeCompare(b.name));
}
