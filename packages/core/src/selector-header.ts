import parse from "css-tree/selector-parser";

import type { ParsedDoc } from "./grammar/model.ts";

/** Resolves the first compound and top-level combinators from an authored selector AST. */
export function resolveSelectorHeader(doc: ParsedDoc): void {
  const selector = doc.fullSelector;
  if (!selector) return;
  try {
    const ast = parse(selector, {
      context: "selector",
      positions: true,
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "Selector") return;
    const nodes = ast.children.toArray();
    const combinator = nodes.findIndex((node) => node.type === "Combinator");
    const last = nodes[(combinator === -1 ? nodes.length : combinator) - 1];
    if (!last?.loc) return;
    doc.className = selector.slice(0, last.loc.end.offset).trim();
    doc.selectorHasCombinator = combinator !== -1;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
}
