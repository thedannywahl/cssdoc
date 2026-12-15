import parse from "css-tree/selector-parser";
import { ident } from "css-tree/utils";

/** Reads class names from top-level compounds in each selector branch. */
export function selectorClassNames(selector: string): string[] {
  try {
    const ast = parse(selector, {
      context: "selectorList",
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "SelectorList") return [];
    return ast.children
      .toArray()
      .flatMap((branch) =>
        branch.type === "Selector"
          ? branch.children
              .toArray()
              .flatMap((node) => (node.type === "ClassSelector" ? [ident.decode(node.name)] : []))
          : [],
      );
  } catch (error) {
    if (error instanceof SyntaxError) return [];
    throw error;
  }
}
