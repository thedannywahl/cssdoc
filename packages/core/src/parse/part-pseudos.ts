import { generate, ident, parse, type CssNode } from "css-tree";
import type { ChildNode } from "postcss";

import type { InlineCommentMode } from "../configuration.ts";
import type { ParsedDoc } from "../grammar.ts";
import type { CssPart, CssPseudoElement, ParseOptions } from "../model.ts";
import type { ModifierMatcher } from "../modifier.ts";
import { partOwnersForSubject, partPseudoKey } from "../part-pseudo-identity.ts";
import { selectorBranches } from "../selector-classes.ts";
import { selectorKey } from "../selector-normalization.ts";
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

/** Derives native pseudos from top-level selector nodes without inspecting relational arguments. */
function collectBranchPseudos(
  branch: Extract<CssNode, { type: "Selector" }>,
  parts: readonly CssPart[],
  matcher: ModifierMatcher,
  description?: string,
): void {
  const nodes = branch.children.toArray();
  const index = nodes.findIndex((node) => node.type === "PseudoElementSelector");
  const pseudo = nodes[index];
  if (pseudo?.type !== "PseudoElementSelector" || pseudo.children) return;
  const name = ident.decode(pseudo.name).toLowerCase();
  if (matcher.pseudoElementsIn(`::${name}`).length === 0) return;
  const owners = parts.filter((part) => ownsPseudo(part, nodes.slice(0, index), matcher));
  if (owners.length !== 1) return;
  const part = owners[0];
  part.pseudoElements ??= [];
  if (!part.pseudoElements.some((item) => item.name === name)) {
    part.pseudoElements.push({ name, ...(description ? { description } : {}) });
  }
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
    const owners = partOwnersForSubject(parts, authored.owner);
    if (owners.length !== 1) continue;
    const part = owners[0];
    const target = partPseudoKey(part, { name: authored.pseudo });
    if (target.status !== "valid") continue;
    const candidates = (part.pseudoElements ?? []).filter((pseudo) => {
      const key = partPseudoKey(part, pseudo);
      return key.status === "valid" && key.key === target.key;
    });
    if (candidates.length === 1) {
      selected.set(candidates[0], { part, pseudo: candidates[0], authored });
    }
  }
  return [...selected.values()];
}

/** Applies unambiguous aliases and prose to CSS-derived part pseudo-elements. */
function applyAnnotations(items: readonly Annotation[], inlineMode: InlineCommentMode): void {
  const names = new Map(
    items.map(({ pseudo, authored }) => [pseudo, authored.name ?? pseudo.name]),
  );
  for (const { part, pseudo, authored } of items) {
    const name = names.get(pseudo);
    const conflicts = (part.pseudoElements ?? []).some(
      (other) => other !== pseudo && (names.get(other) ?? other.name) === name,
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
  for (const { selector, rule } of partPseudoSelectors(
    nodes,
    interpolations,
    generatedRoot ? ["&"] : undefined,
  )) {
    for (const branch of selectorBranches(selector)) {
      collectBranchPseudos(branch, parts, matcher, acc.partPseudoRuleDescriptions.get(rule));
    }
  }
  applyAnnotations(annotations(doc, parts), inlineMode);
  for (const part of parts) part.pseudoElements?.sort((a, b) => a.name.localeCompare(b.name));
}
