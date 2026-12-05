import { DOT_CHAR, type NamedRegExp } from "@cssdoc/regex";
import { parse as parseSelector } from "css-tree";

import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";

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

/** Remove `&`/`:scope` tokens from a selector fragment so they can't be mistaken for the record's base
 * by {@link ModifierMatcher}'s matchers — used when the enclosing `@scope` doesn't resolve to this
 * record's own base (see {@link scopeMatchesBase}). */
export function neutralizeAmp(selector: string): string {
  const AMP: RegExp = /&/gu;
  const SCOPE: RegExp = /:scope\b/gu;
  return selector.replaceAll(AMP, "").replaceAll(SCOPE, "");
}
