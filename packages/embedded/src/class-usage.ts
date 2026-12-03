import {
  type NamedRegExp,
  JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE,
  NON_WHITESPACE_RUN,
  BACKTICK_CHAR,
  BRACE_OPEN_CHAR,
  DOLLAR_CHAR,
} from "@cssdoc/regex";

import { maskComments } from "./comments.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { skipInterpolation } from "./js-lexemes.ts";

/** One class token used on an element, with its offset span in the source. */
export interface ClassToken {
  /** Class token text. */
  token: string;
  /** 0-based UTF-16 start offset in the host source. */
  start: number;
  /** Exclusive 0-based UTF-16 end offset in the host source. */
  end: number;
}

/** Every class token found on one element — across `class`/`className`/`:class`/`class:name`. */
export interface ClassUsageSite {
  /** The host tag name for the usage site, lowercased when available (e.g. `button`). */
  elementName?: string;
  /** Class tokens found on this element. */
  tokens: ClassToken[];
}
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures an opening tag name and its attribute text. */
const TAG = /<(?<name>[A-Za-z][\w.-]*)\b(?<attributes>[^>]*)>/gu as NamedRegExp<
  LocalCaptureNames["class-usage.TAG"]
>;
// Static `class="…"` / `className="…"` — not `:class` / `v-bind:class` (excluded by the lookbehind).
/** Captures static class and className attribute values. */
const STATIC_CLASS =
  /(?<![:\w-])(?:className|class)\s*=\s*(?<quoted>"(?<doubleValue>[^"]*)"|'(?<singleValue>[^']*)')/gu as NamedRegExp<
    LocalCaptureNames["class-usage.STATIC_CLASS"]
  >;
// JSX brace value: `className={ … }` / `class={ … }` (string/template literals inside are class names).
/** Captures a braced JSX class or className expression. */
const JSX_CLASS = /(?<![:\w-])(?:className|class)\s*=\s*\{(?<expression>[^{}]*)\}/gu as NamedRegExp<
  LocalCaptureNames["class-usage.JSX_CLASS"]
>;
// Vue bound value: `:class="…"` / `v-bind:class="…"` (string literals inside the expression).
/** Captures a quoted Vue-bound class expression. */
const VUE_BOUND =
  /(?::class|v-bind:class)\s*=\s*(?<quoted>"(?<doubleValue>[^"]*)"|'(?<singleValue>[^']*)')/gu as NamedRegExp<
    LocalCaptureNames["class-usage.VUE_BOUND"]
  >;
// Svelte directive: `class:name` toggles the class `name`.
/** Captures a Svelte class directive and its class name. */
const SVELTE_CLASS = /\bclass:(?<name>[\w-]+)/gu as NamedRegExp<
  LocalCaptureNames["class-usage.SVELTE_CLASS"]
>;
/** Reuses the shared JavaScript string and template-literal pattern. */
const STRING_LITERAL = new RegExp(
  JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE,
  "gu",
) as typeof JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches non-whitespace class tokens. */
const WORD = new RegExp(NON_WHITESPACE_RUN, "gu");
/* oxlint-disable jsdoc/require-yields -- @yields is not part of the repository's TSDoc vocabulary. */
/** Iterates a clone of a global named-capture regex without changing its cursor. */
function* namedMatches<Names extends string>(pattern: NamedRegExp<Names>, source: string) {
  if (!pattern.global) throw new TypeError("Named match iteration requires a global regex");
  // Like matchAll, iterate a clone so callers retain their cursor, including on early exit.
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Native clones retain their source capture contract. */
  const matcher = new RegExp(pattern) as NamedRegExp<Names>;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  matcher.lastIndex = pattern.lastIndex;
  for (let match = matcher.exec(source); match; match = matcher.exec(source)) {
    if (match[0].length === 0) {
      const point = source.codePointAt(matcher.lastIndex);
      matcher.lastIndex +=
        (matcher.unicode || matcher.unicodeSets) && point !== undefined && point > 0xff_ff ? 2 : 1;
    }
    yield match;
  }
}
/* oxlint-enable jsdoc/require-yields */

/** Returns a required class-usage capture or throws when absent. */
function requiredClassCapture(value: string | undefined): string {
  if (value === undefined) throw new Error("Required class-usage capture did not participate");
  return value;
}

/** Blank every `${ … }` interpolation in a template-literal body to same-length spaces, so a static
 * prefix like `-icon-` followed by an interpolation still tokenizes to `-icon-` instead of the raw expression
 * text (which would never match a documented modifier or its `*` family). */
function maskTemplateInterpolations(body: string): string {
  let out = body;
  for (let i = 0; i < out.length; i++) {
    if (out[i] === DOLLAR_CHAR && out[i + 1] === BRACE_OPEN_CHAR) {
      const end = skipInterpolation(out, i);
      out = out.slice(0, i) + " ".repeat(end - i) + out.slice(end);
    }
  }
  return out;
}

/** Adds whitespace-separated class tokens with absolute source offsets. */
function pushClassWords(tokens: ClassToken[], raw: string, rawBase: number): void {
  for (const word of raw.matchAll(WORD)) {
    const start = rawBase + (word.index ?? 0);
    tokens.push({ token: word[0], start, end: start + word[0].length });
  }
}

/** Extracts string literals from an expression and adds their class tokens. */
function pushClassLiterals(tokens: ClassToken[], expression: string, expressionBase: number): void {
  for (const match of namedMatches(STRING_LITERAL, expression)) {
    const value = requiredClassCapture(match.groups.value);
    const body = match.groups.quote === BACKTICK_CHAR ? maskTemplateInterpolations(value) : value;
    pushClassWords(tokens, body, expressionBase + match.index + 1);
  }
}

/** Collects class tokens from static, JSX, Vue, and Svelte attributes. */
function classAttributeTokens(attrs: string, base: number): ClassToken[] {
  const tokens: ClassToken[] = [];
  for (const match of namedMatches(STATIC_CLASS, attrs)) {
    const raw = match.groups.doubleValue ?? match.groups.singleValue ?? "";
    pushClassWords(tokens, raw, base + match.index + match[0].length - 1 - raw.length);
  }
  for (const match of namedMatches(JSX_CLASS, attrs)) {
    const expression = requiredClassCapture(match.groups.expression);
    pushClassLiterals(
      tokens,
      expression,
      base + match.index + match[0].length - 1 - expression.length,
    );
  }
  for (const match of namedMatches(VUE_BOUND, attrs)) {
    const raw = match.groups.doubleValue ?? match.groups.singleValue ?? "";
    pushClassLiterals(tokens, raw, base + match.index + match[0].length - 1 - raw.length);
  }
  for (const match of namedMatches(SVELTE_CLASS, attrs)) {
    const name = requiredClassCapture(match.groups.name);
    const start = base + match.index + match[0].length - name.length;
    tokens.push({ token: name, start, end: start + name.length });
  }
  return tokens;
}

/**
 * Scan a host document (HTML, JSX, Vue, Svelte, …) for the places component classes are **used**, so
 * the consumer-usage rules (unknown-modifier/part/state) can run in templates. Returns one site per
 * element with every class token and its source offset. Dynamic expressions are best-effort — only
 * string/template **literals** are read (a `:class="{ active: x }"` object key or a computed name is
 * not), which is enough for the common `class="…"`, `:class="[ '…' ]"`, and `class:name` forms. A
 * template literal's `${…}` interpolations are masked out before tokenizing, so an `-icon-` prefix
 * reads as the static prefix `-icon-` rather than the raw (unmatchable) expression text.
 *
 * @param source - The complete host-language source to scan.
 * @returns Class usage sites in source order, with offsets into the original source.
 */
export function scanClassUsages(source: string): ClassUsageSite[] {
  const sites: ClassUsageSite[] = [];
  // Blank comments first (same length, so offsets still map to `source`) — commented-out markup like
  // `<!-- <div class="tabs tabs--boxed"></div> -->` must not be read as a real usage.
  const scanned = maskComments(source);
  for (const tag of namedMatches(TAG, scanned)) {
    const attrs = tag.groups.attributes;
    if (!attrs) continue;
    const elementName = tag.groups.name?.toLowerCase();
    const base = (tag.index ?? 0) + tag[0].length - 1 - attrs.length; // absolute start of the attrs
    const tokens = classAttributeTokens(attrs, base);
    if (tokens.length > 0) sites.push({ tokens, ...(elementName ? { elementName } : {}) });
  }
  return sites;
}
