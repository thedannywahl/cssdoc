import type { CssNode } from "css-tree";
import { ident, string } from "css-tree/utils";

import type { ModifierHit, ModifierMatcher } from "./modifier.ts";
import { selectorBranches } from "./selector-classes.ts";

/** Reads a class-attribute modifier when it follows the base class or scope. */
function attributeModifier(
  node: Extract<CssNode, { type: "AttributeSelector" }>,
  matcher: ModifierMatcher,
  selector: string,
): ModifierHit | undefined {
  if (matcher.convention.structure === "attribute") {
    if (!node.loc) throw new Error("Attribute selector source positions are missing.");
    const token = selector.slice(node.loc.start.offset, node.loc.end.offset);
    const name = matcher.normalizeMember(token);
    return matcher.looksLikeUsage(name) ? { name, ...matcher.analyze(name) } : undefined;
  }
  if (node.name.name !== "class" || !node.matcher || !node.value) return undefined;
  const value =
    node.value.type === "String" ? string.decode(node.value.value) : ident.decode(node.value.name);
  return matcher.modifierForClassAttribute(node.matcher.slice(0, -1), value);
}

/** Identifies the base token to which following attributes attach. */
function isBaseAnchor(node: CssNode, base: string, allowScope = true): boolean {
  return (
    (node.type === "ClassSelector" && ident.decode(node.name) === base) ||
    (allowScope &&
      (node.type === "NestingSelector" ||
        (node.type === "PseudoClassSelector" && node.name === "scope" && !node.children)))
  );
}

/** Keeps recognized modifiers in source order. */
function appendModifier(hits: ModifierHit[], hit: ModifierHit | undefined): void {
  if (hit) hits.push(hit);
}

/** Tracks the base token and the modifiers collected in one branch. */
interface ClassBranchState {
  attached: boolean;
  chained: boolean;
  hits: ModifierHit[];
}

/** Classifies a class node and updates its relationship to the base. */
function collectClass(
  node: Extract<CssNode, { type: "ClassSelector" }>,
  base: string,
  matcher: ModifierMatcher,
  state: ClassBranchState,
): void {
  const name = ident.decode(node.name);
  if (state.chained) appendModifier(state.hits, matcher.chainedModifierForClass(name));
  appendModifier(state.hits, matcher.suffixModifierForClass(name, base));
  state.attached = isBaseAnchor(node, base);
  state.chained =
    state.attached || (state.chained && matcher.chainedModifierForClass(name, true) !== undefined);
}

/** Reads class modifiers and class attributes in one selector branch. */
function classBranchModifiers(
  branch: Extract<CssNode, { type: "Selector" }>,
  base: string,
  matcher: ModifierMatcher,
  allowScope: boolean,
  selector: string,
): ModifierHit[] {
  const state: ClassBranchState = { hits: [], attached: false, chained: false };
  for (const node of branch.children) {
    if (node.type === "AttributeSelector" && state.attached) {
      appendModifier(state.hits, attributeModifier(node, matcher, selector));
      state.chained = false;
      continue;
    }
    if (node.type === "PseudoClassSelector" && node.name !== "scope") continue;
    if (node.type === "ClassSelector") {
      collectClass(node, base, matcher, state);
      continue;
    }
    state.attached = isBaseAnchor(node, base, allowScope);
    state.chained = state.attached;
  }
  return state.hits;
}

/** Extracts modifier selectors from selector nodes. */
export function selectorModifiers(
  selector: string,
  base: string,
  matcher: ModifierMatcher,
  allowScope = true,
): ModifierHit[] {
  const hits = selectorBranches(selector, matcher.convention.structure === "attribute").flatMap(
    (branch) => classBranchModifiers(branch, base, matcher, allowScope, selector),
  );
  return [...new Map(hits.map((hit) => [hit.name, hit])).values()];
}
