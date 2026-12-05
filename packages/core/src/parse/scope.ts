import { DOT_CHAR, type NamedRegExp } from "@cssdoc/regex";
import { generate, ident, parse as parseSelector, type CssNode } from "css-tree";
import type { ChildNode } from "postcss";

import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";

/** Checks for a style rule or in-rule declaration, excluding keyframe steps. */
export function containsStyleRule(nodes: readonly ChildNode[], inStyleRule: boolean): boolean {
  return nodes.some((node) => {
    if (node.type === "rule") return true;
    if (node.type === "decl") return inStyleRule;
    if (node.type !== "atrule" || !node.nodes) return false;
    const name = node.name.toLowerCase();
    return (
      name !== "keyframes" &&
      !name.endsWith("-keyframes") &&
      containsStyleRule(node.nodes, inStyleRule)
    );
  });
}

/** Matches an opening parenthesis at the start of an `@scope` prelude. */
const OPEN_PAREN: RegExp = /^\(/u;
/** Matches a closing parenthesis at the end of an `@scope` prelude. */
const CLOSE_PAREN: RegExp = /\)$/u;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Parses a simple class selector from an `@scope` prelude. */
const SCOPE_CLASS = /^\.(?<name>[\w-]+)$/u as NamedRegExp<
  LocalCaptureNames["parse/scope.SCOPE_CLASS"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/**
 * Reduce an `@scope` at-rule's `params` (e.g. `(.pfx-alert)`) to a bare class name, or `undefined` for
 * anything that isn't a single simple class selector (a multi-selector or non-class prelude can't be
 * resolved to "this is the record's own base" safely, so `&`/`:scope` inside it are left unmatched).
 */
export function scopePreludeBase(params: string): string | undefined {
  const inner = params.trim().replace(OPEN_PAREN, "").replace(CLOSE_PAREN, "").trim();
  return SCOPE_CLASS.exec(inner)?.groups.name;
}

/**
 * Whether an `@scope`'s prelude base is the record's own base — exactly, or as the literal prefix of an
 * authored compound base selector built on it (e.g. a base of `pfx-transition.-transition-fade-entering`
 * for a prelude of `pfx-transition`). Only when this holds does `&`/`:scope` inside that `@scope` mean
 * "this record's own base" — otherwise the `@scope` belongs to a different record (commonly a parent
 * component reaching into this one as a member, or a sibling part's own scope), and `&`/`:scope` there
 * refer to THAT selector, not this record's.
 */
export function scopeMatchesBase(preludeBase: string | undefined, baseNoDot: string): boolean {
  return (
    preludeBase !== undefined &&
    (preludeBase === baseNoDot || baseNoDot.startsWith(`${preludeBase}${DOT_CHAR}`))
  );
}

/**
 * Whether a single selector branch (no commas) keeps `&`/`:scope` meaning "the same scope root" one
 * nesting level deeper — true for `&`, `&.-mod`, `&::before`, `&:hover` (chained onto the same compound,
 * no combinator); false once a combinator introduces a new compound (`& > .part`, `.part &`, …), since
 * a rule nested inside THAT one would have `&` refer to the new compound, not the original scope root.
 */
export function ampStaysAtScope(branch: string): boolean {
  try {
    const selector = parseSelector(branch, {
      context: "selector",
      onParseError(error) {
        throw error;
      },
    });
    if (selector.type !== "Selector") return false;
    const nodes = selector.children.toArray();
    const first = nodes[0];
    if (
      first?.type !== "NestingSelector" &&
      !(first?.type === "PseudoClassSelector" && first.name === "scope" && !first.children)
    ) {
      return false;
    }

    return nodes.every((node) => node.type !== "Combinator" && node.type !== "Raw");
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

/** Returns the root's final compound, excluding ancestor and descendant surfaces. */
export function rootCompound(
  branch: string,
  base: string,
  ampBase?: string,
  modifiers: readonly string[] = [],
  typeRoot = false,
  authoredSelector?: string,
): string | undefined {
  try {
    const selector = parseSelector(branch, { context: "selector" });
    const expected = parseSelector(authoredSelector ?? (typeRoot ? base : `.${base}`), {
      context: "selector",
    });
    if (selector.type !== "Selector" || expected.type !== "Selector") return undefined;
    const nodes = selector.children.toArray();
    const lastCombinator = nodes.findLastIndex((node) => node.type === "Combinator");
    const compound = nodes.slice(lastCombinator + 1);
    const expectedNodes = expected.children.toArray();
    const expectedCombinator = expectedNodes.findLastIndex((node) => node.type === "Combinator");
    if (
      expectedCombinator !== -1 &&
      !ownsAncestors(
        nodes.slice(0, lastCombinator + 1),
        expectedNodes.slice(0, expectedCombinator + 1),
        base,
        ampBase,
      )
    ) {
      return undefined;
    }
    const owns = ownsCompound(
      compound,
      expectedNodes.slice(expectedCombinator + 1),
      base,
      ampBase,
      modifiers,
    );
    return owns
      ? compound
          .filter((node) => rootSurfaceNode(node))
          .map((node) => generate(node))
          .join("")
      : undefined;
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/** Keeps authored ancestor paths while allowing extra qualifiers on those ancestors. */
function ownsAncestors(
  nodes: readonly CssNode[],
  expected: readonly CssNode[],
  base: string,
  ampBase: string | undefined,
): boolean {
  const actualGroups = selectorGroups(nodes);
  const expectedGroups = selectorGroups(expected);
  return (
    actualGroups.length === expectedGroups.length &&
    expectedGroups.every((required, i) => {
      const actual = actualGroups[i].map((node): CssNode => {
        if (
          ampBase === base &&
          (node.type === "NestingSelector" ||
            (node.type === "PseudoClassSelector" && node.name === "scope" && !node.children))
        ) {
          return { type: "ClassSelector", name: base };
        }
        return node;
      });
      return ownsCompound(actual, required, base, undefined, []);
    })
  );
}

/** Separates compounds and combinators without flattening selector arguments. */
function selectorGroups(nodes: readonly CssNode[]): CssNode[][] {
  const groups: CssNode[][] = [];
  let compound: CssNode[] = [];
  for (const node of nodes) {
    if (node.type === "Combinator") {
      groups.push(compound, [node]);
      compound = [];
    } else {
      compound.push(node);
    }
  }
  groups.push(compound);
  return groups;
}

/** Requires every authored root selector unless nesting or a rooted alternative supplies it. */
function ownsCompound(
  nodes: readonly CssNode[],
  expected: readonly CssNode[],
  base: string,
  ampBase: string | undefined,
  modifiers: readonly string[],
): boolean {
  return (
    nodes.some((node) => ownsRoot(node, expected, base, ampBase, modifiers)) ||
    expected
      .filter((required) => required.type !== "TypeSelector" || required.name !== "*")
      .every((required) =>
        nodes.some((node) => {
          if (required.type === "ClassSelector" && node.type === "ClassSelector") {
            const name = ident.decode(node.name);
            return (
              name === ident.decode(required.name) ||
              (expected.length === 1 && modifiers.includes(name))
            );
          }
          if (required.type === "TypeSelector" && node.type === "TypeSelector") {
            return ident.decode(node.name) === ident.decode(required.name);
          }
          return generate(required) === generate(node);
        }),
      )
  );
}

/** Recognizes root selectors through subject-preserving selector alternatives. */
function ownsRoot(
  node: CssNode,
  expected: readonly CssNode[],
  base: string,
  ampBase: string | undefined,
  modifiers: readonly string[],
): boolean {
  if (node.type === "NestingSelector") return ampBase === base;
  if (node.type !== "PseudoClassSelector") return false;
  if (node.name === "scope") return !node.children && ampBase === base;
  if (!["is", "where"].includes(node.name)) return false;
  const list = node.children?.first;
  if (list?.type !== "SelectorList") return false;
  const alternatives = list.children.toArray();
  return (
    alternatives.length > 0 &&
    alternatives.every((selector) => {
      const children = compoundChildren(selector);
      return children ? ownsCompound(children, expected, base, ampBase, modifiers) : false;
    })
  );
}

/** Excludes relational pseudo-class arguments from the root surface scan. */
function rootSurfaceNode(node: CssNode): boolean {
  if (node.type !== "PseudoClassSelector" || !node.children) return true;
  if (node.name === "has") return false;
  const list = node.children.first;
  if (list?.type !== "SelectorList") return true;
  const alternatives = list.children.toArray();
  return alternatives.every((selector) => {
    const children = compoundChildren(selector);
    return children?.every((child) => rootSurfaceNode(child)) ?? false;
  });
}

/** Selects a compound without crossing a relational combinator. */
function compoundChildren(node: CssNode): CssNode[] | undefined {
  if (node.type !== "Selector") return undefined;
  const children = node.children.toArray();
  return children.every((child) => child.type !== "Combinator" && child.type !== "Raw")
    ? children
    : undefined;
}
/** Remove `&`/`:scope` tokens from a selector fragment so they can't be mistaken for the record's base
 * by {@link ModifierMatcher}'s matchers — used when the enclosing `@scope` doesn't resolve to this
 * record's own base (see {@link scopeMatchesBase}). */
export function neutralizeAmp(selector: string): string {
  const AMP: RegExp = /&/gu;
  const SCOPE: RegExp = /:scope\b/gu;
  return selector.replaceAll(AMP, "").replaceAll(SCOPE, "");
}
