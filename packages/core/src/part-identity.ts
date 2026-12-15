import type { CssNode } from "css-tree";
import parse from "css-tree/selector-parser";
import { ident } from "css-tree/utils";

import type { CssDocConfiguration } from "./configuration.ts";
import { deriveSelectorName, parsePartArg } from "./grammar/headers.ts";
import type { ParsedDoc } from "./grammar/model.ts";
import type { ModifierMatcher } from "./modifier.ts";
import { selectorBranches, selectorClassNames } from "./selector-classes.ts";
import { finalSelectorCompound } from "./structure-boundaries.ts";

/** Reads classes after the last combinator without visiting nested selector functions. */
function finalCompoundClasses(ast: Extract<CssNode, { type: "Selector" }>): string[] {
  const nodes = ast.children.toArray();
  const lastCombinator = nodes.findLastIndex((node) => node.type === "Combinator");
  return nodes
    .slice(lastCombinator + 1)
    .flatMap((node) => (node.type === "ClassSelector" ? [ident.decode(node.name)] : []));
}

/** Returns the class identities in a selector's final compound. */
export function selectorPartClassNames(selector: string): string[] {
  try {
    const ast = parse(selector, {
      context: "selector",
      onParseError(error) {
        throw error;
      },
    });
    return ast.type === "Selector" ? finalCompoundClasses(ast) : [];
  } catch (error) {
    if (error instanceof SyntaxError) return [];
    throw error;
  }
}

/** Reads an authored wildcard family consisting of one class and a trailing `*`. */
export function selectorPartFamilyName(selector: string): string | undefined {
  if (!selector.endsWith("*")) return undefined;
  const prefix = selector.slice(0, -1);
  if (!prefix.startsWith(".") || prefix.trimEnd() !== prefix) return undefined;
  const branches = selectorBranches(prefix);
  if (branches.length !== 1 || branches[0].children.size !== 1) return undefined;
  const node = branches[0].children.first;
  return node?.type === "ClassSelector" ? `${ident.decode(node.name)}*` : undefined;
}

/** Finds BEM parts from class selector nodes, not text inside attribute values. */
export function selectorElements(
  selector: string,
  base: string,
  matcher: ModifierMatcher,
): ReturnType<ModifierMatcher["elementsIn"]> {
  const elements = new Map<string, ReturnType<ModifierMatcher["elementsIn"]>[number]>();
  for (const name of selectorClassNames(selector)) {
    const element = matcher.elementForClass(name, base);
    if (!element) continue;
    const current = elements.get(element.name);
    if (!current) {
      elements.set(element.name, element);
      continue;
    }
    for (const modifier of element.modifiers) {
      if (!current.modifiers.some((item) => item.name === modifier.name)) {
        current.modifiers.push(modifier);
      }
    }
  }
  return [...elements.values()];
}

/** Finds distinct CSS-derived part names in a selector's final compound. */
export function selectorPartCandidates(
  selector: string,
  names: Pick<ReadonlySet<string>, "has">,
): string[] {
  return [...new Set(selectorPartClassNames(selector))].filter((name) => names.has(name));
}

/** A bare `:is()` can refer to multiple parts rather than one authored part. */
export function isStandalonePartUnion(selector: string): boolean {
  try {
    const ast = parse(selector, {
      context: "selector",
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "Selector" || ast.children.size !== 1) return false;
    const node = ast.children.first;
    return node?.type === "PseudoClassSelector" && ident.decode(node.name).toLowerCase() === "is";
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

/** Returns the first class in a subject's final compound, or its existing non-class name. */
export function selectorPartName(selector: string): string {
  const fallback = deriveSelectorName(finalSelectorCompound(selector) || selector);
  return selectorPartClassNames(selector)[0] ?? fallback;
}

/** Parses a part header using CSS selector identity while retaining explicit aliases. */
export function splitAstPartArg(
  rest: string,
  configuration?: CssDocConfiguration,
): { selector: string; name: string; description?: string } {
  const { selector, explicitName, description } = parsePartArg(rest, configuration);
  return {
    selector,
    name: explicitName ?? selectorPartFamilyName(selector) ?? selectorPartName(selector),
    description,
  };
}

/** Rebuilds full-parser part declarations with AST-derived identities. */
export function resolvePartDeclarations(doc: ParsedDoc): void {
  doc.parts.clear();
  doc.partSelectors.clear();
  for (const declaration of doc.surfaceDeclarations) {
    if (declaration.kind !== "part") continue;
    declaration.name =
      declaration.explicitName ??
      selectorPartFamilyName(declaration.selector) ??
      selectorPartName(declaration.selector);
    doc.parts.set(declaration.name, declaration.description);
    if (declaration.selector === `.${declaration.name}`) {
      doc.partSelectors.delete(declaration.name);
    } else {
      doc.partSelectors.set(declaration.name, declaration.selector);
    }
  }
}
