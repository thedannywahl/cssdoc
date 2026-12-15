import type { CssNode } from "css-tree";
import { ident, string } from "css-tree/utils";

import type { ModifierHit, ModifierMatcher } from "./modifier.ts";
import { selectorBranches } from "./selector-classes.ts";

/** Reads a class-attribute modifier when it follows the base class or scope. */
function attributeModifier(
  node: Extract<CssNode, { type: "AttributeSelector" }>,
  matcher: ModifierMatcher,
): ModifierHit | undefined {
  if (node.name.name !== "class" || !node.matcher || !node.value) return undefined;
  const value =
    node.value.type === "String" ? string.decode(node.value.value) : ident.decode(node.value.name);
  return matcher.modifierForClassAttribute(node.matcher.slice(0, -1), value);
}

/** Identifies the base token to which following attributes attach. */
function isBaseAnchor(node: CssNode, base: string): boolean {
  return (
    (node.type === "ClassSelector" && ident.decode(node.name) === base) ||
    node.type === "NestingSelector" ||
    (node.type === "PseudoClassSelector" && node.name === "scope" && !node.children)
  );
}

/** Keeps recognized modifiers in source order. */
function appendModifier(hits: ModifierHit[], hit: ModifierHit | undefined): void {
  if (hit) hits.push(hit);
}

/** Reads suffix classes and class attributes in one selector branch. */
function suffixBranchModifiers(
  branch: Extract<CssNode, { type: "Selector" }>,
  base: string,
  matcher: ModifierMatcher,
): ModifierHit[] {
  const hits: ModifierHit[] = [];
  let attached = false;
  for (const node of branch.children) {
    if (node.type === "AttributeSelector" && attached) {
      appendModifier(hits, attributeModifier(node, matcher));
      continue;
    }
    attached = isBaseAnchor(node, base);
    if (node.type !== "ClassSelector") continue;
    appendModifier(hits, matcher.suffixModifierForClass(ident.decode(node.name), base));
  }
  return hits;
}

/** Extracts suffix modifiers from selector nodes and preserves other convention handling. */
export function selectorModifiers(
  selector: string,
  base: string,
  matcher: ModifierMatcher,
): ModifierHit[] {
  if (matcher.convention.structure !== "suffix") return matcher.modifiersIn(selector, base);
  const hits = selectorBranches(selector).flatMap((branch) =>
    suffixBranchModifiers(branch, base, matcher),
  );
  return [...new Map(hits.map((hit) => [hit.name, hit])).values()];
}
