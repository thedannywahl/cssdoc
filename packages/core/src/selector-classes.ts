import type { CssNode } from "css-tree";
import parse from "css-tree/selector-parser";
import { ident } from "css-tree/utils";

/** Parses the top-level branches of a selector list. */
export function selectorBranches(
  selector: string,
  positions = false,
): Array<Extract<CssNode, { type: "Selector" }>> {
  try {
    const ast = parse(selector, {
      context: "selectorList",
      positions,
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "SelectorList") return [];
    return ast.children.toArray().filter((branch) => branch.type === "Selector");
  } catch (error) {
    if (error instanceof SyntaxError) return [];
    throw error;
  }
}

/** Reads class names from top-level compounds in each selector branch. */
export function selectorClassNames(selector: string): string[] {
  return selectorBranches(selector).flatMap((branch) =>
    branch.children
      .toArray()
      .flatMap((node) => (node.type === "ClassSelector" ? [ident.decode(node.name)] : [])),
  );
}
