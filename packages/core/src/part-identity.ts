import { ident, parse, type CssNode } from "css-tree";

import type { CssDocConfiguration } from "./configuration.ts";
import { deriveSelectorName, parsePartArg } from "./grammar/headers.ts";
import type { ParsedDoc } from "./grammar/model.ts";
import { finalSelectorCompound } from "./structure-boundaries.ts";

/** Reads the first class after the last combinator without visiting nested selector functions. */
function finalCompoundClass(ast: Extract<CssNode, { type: "Selector" }>): string | undefined {
  const nodes = ast.children.toArray();
  const lastCombinator = nodes.findLastIndex((node) => node.type === "Combinator");
  const firstClass = nodes.slice(lastCombinator + 1).find((node) => node.type === "ClassSelector");
  return firstClass?.type === "ClassSelector" ? ident.decode(firstClass.name) : undefined;
}

/** Returns the first class in a subject's final compound, or its existing non-class name. */
export function selectorPartName(selector: string): string {
  const fallback = deriveSelectorName(finalSelectorCompound(selector) || selector);
  try {
    const ast = parse(selector, {
      context: "selector",
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "Selector") return fallback;
    return finalCompoundClass(ast) ?? fallback;
  } catch (error) {
    if (error instanceof SyntaxError) return fallback;
    throw error;
  }
}

/** Parses a part header using CSS selector identity while retaining explicit aliases. */
export function splitAstPartArg(
  rest: string,
  configuration?: CssDocConfiguration,
): { selector: string; name: string; description?: string } {
  const { selector, explicitName, description } = parsePartArg(rest, configuration);
  return { selector, name: explicitName ?? selectorPartName(selector), description };
}

/** Rebuilds full-parser part declarations with AST-derived identities. */
export function resolvePartDeclarations(doc: ParsedDoc): void {
  doc.parts.clear();
  doc.partSelectors.clear();
  for (const declaration of doc.surfaceDeclarations) {
    if (declaration.kind !== "part") continue;
    declaration.name = declaration.explicitName ?? selectorPartName(declaration.selector);
    doc.parts.set(declaration.name, declaration.description);
    if (declaration.selector === `.${declaration.name}`) {
      doc.partSelectors.delete(declaration.name);
    } else {
      doc.partSelectors.set(declaration.name, declaration.selector);
    }
  }
}
