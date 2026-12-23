import type { CssNode, List } from "css-tree";

/** Returns the sole child of the requested AST type, if present. */
export function onlyChild<T extends CssNode["type"]>(
  children: List<CssNode>,
  type: T,
): Extract<CssNode, { type: T }> | undefined;
/** Returns the sole child of the requested AST type, if present. */
export function onlyChild(children: List<CssNode>, type: CssNode["type"]): CssNode | undefined {
  const child = children.size === 1 ? children.first : null;
  return child?.type === type ? child : undefined;
}

/** Reads the selector-list argument of a pseudo-class when CSS-tree parsed one. */
export function pseudoSelectorList(
  node: Extract<CssNode, { type: "PseudoClassSelector" }>,
): Extract<CssNode, { type: "SelectorList" }> | undefined {
  const first = node.children?.first;
  return first?.type === "SelectorList" ? first : undefined;
}
