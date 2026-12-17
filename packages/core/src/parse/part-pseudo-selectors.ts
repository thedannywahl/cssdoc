import { generate, parse, type CssNode } from "css-tree";
import type { ChildNode, Rule } from "postcss";

import { staticSelectorForRule } from "../interpolated-selector.ts";
import { hasDynamicAtRulePrelude } from "../interpolation.ts";
import type { ParseOptions } from "../model.ts";
import { selectorBranches } from "../selector-classes.ts";

/** Identifies the scope subject without entering selector arguments. */
function isScopeSubject(node: CssNode): boolean {
  return node.type === "PseudoClassSelector" && node.name === "scope" && !node.children;
}

/** Replaces one top-level nesting or scope subject. */
function expandNode(node: CssNode, parent: string, scope: string): string {
  if (node.type === "NestingSelector") return parent;
  return isScopeSubject(node) ? scope : generate(node);
}

/** Expands one branch against its applicable parent and scope roots. */
function expandBranch(
  branch: Extract<CssNode, { type: "Selector" }>,
  parents: readonly string[] | undefined,
  scopes: readonly string[] | undefined,
): string[] {
  const nodes = branch.children.toArray();
  const hasNesting = nodes.some((node) => node.type === "NestingSelector");
  const hasScope = nodes.some((node) => isScopeSubject(node));
  if ((hasNesting && !parents?.length) || (hasScope && !scopes?.length)) return [];
  return (parents?.length ? parents : [""]).flatMap((parent) =>
    (hasScope ? (scopes ?? []) : [""]).map((scope) => {
      const text = nodes.map((node) => expandNode(node, parent, scope)).join("");
      return parent && !hasNesting && !hasScope ? `${parent} ${text}` : text;
    }),
  );
}

/** Expands top-level nesting and scope subjects without entering relational selector arguments. */
function expandSelectors(
  selector: string,
  parents: readonly string[] | undefined,
  scopes: readonly string[] | undefined,
): string[] {
  return selectorBranches(selector).flatMap((branch) => expandBranch(branch, parents, scopes));
}

/** Reads the explicit roots of an at-scope prelude. */
export function scopeRoots(params: string): string[] | undefined {
  try {
    const prelude = parse(params, {
      context: "atrulePrelude",
      atrule: "scope",
      onParseError(error) {
        throw error;
      },
    });
    if (prelude.type !== "AtrulePrelude" || prelude.children.size !== 1) return undefined;
    const scope = prelude.children.first;
    if (scope?.type !== "Scope" || scope.root?.type !== "SelectorList") return undefined;
    return scope.root.children.toArray().map((selector) => generate(selector));
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/** Collects expanded selectors from style rules without treating keyframes as selectors. */
function partPseudoSelectors(
  nodes: readonly ChildNode[],
  interpolations?: ParseOptions["interpolations"],
  parents?: readonly string[],
  scopes?: readonly string[],
): Array<{ selector: string; rule: Rule }> {
  const selectors: Array<{ selector: string; rule: Rule }> = [];
  for (const node of nodes) {
    if (node.type === "rule") {
      const current = expandSelectors(staticSelectorForRule(node, interpolations), parents, scopes);
      selectors.push(
        ...current.map((selector) => ({ selector, rule: node })),
        ...partPseudoSelectors(node.nodes, interpolations, current, scopes),
      );
    } else if (node.type === "atrule" && node.nodes) {
      selectors.push(...atRuleSelectors(node, interpolations, parents, scopes));
    }
  }
  return selectors;
}

/** Expands eligible source selectors into top-level branches with their originating rule. */
export function partSurfaceBranches(
  nodes: readonly ChildNode[],
  interpolations: ParseOptions["interpolations"],
  generatedRoot: boolean,
): Array<{ branch: Extract<CssNode, { type: "Selector" }>; rule: Rule }> {
  return partPseudoSelectors(nodes, interpolations, generatedRoot ? ["&"] : undefined).flatMap(
    ({ selector, rule }) => selectorBranches(selector).map((branch) => ({ branch, rule })),
  );
}

/** Traverses eligible at-rules with the appropriate scope context. */
function atRuleSelectors(
  node: Extract<ChildNode, { type: "atrule" }>,
  interpolations: ParseOptions["interpolations"],
  parents: readonly string[] | undefined,
  scopes: readonly string[] | undefined,
): Array<{ selector: string; rule: Rule }> {
  if (!node.nodes) return [];
  const name = node.name.toLowerCase();
  if (name === "keyframes" || name.endsWith("-keyframes")) return [];
  if (name !== "scope") return partPseudoSelectors(node.nodes, interpolations, parents, scopes);
  if (hasDynamicAtRulePrelude(node, interpolations)) return [];
  const roots = scopeRoots(node.params);
  const expanded = roots?.flatMap((root) => expandSelectors(root, parents, scopes));
  return partPseudoSelectors(node.nodes, interpolations, expanded, expanded);
}
