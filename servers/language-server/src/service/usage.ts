import { scanClassUsages } from "@cssdoc/embedded";
import type { ClassUsage, CssDocIndex } from "@cssdoc/index";
import { checkClassUsage, type RuleSeverities } from "@cssdoc/providers";
import { HTML_QUOTED_ATTRIBUTE, NON_WHITESPACE_RUN, type NamedRegExp } from "@cssdoc/regex";
import { isRuleId } from "@cssdoc/rules";
import { ruleDocsUrl } from "@cssdoc/rules/docs";

import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import { rangeOf, spanFromOffsets } from "./position.ts";
import type { ConfigScope, LspDiagnostic } from "./types.ts";

/** Global scanner for tokens in attribute values. */
const NON_WHITESPACE = new RegExp(NON_WHITESPACE_RUN, "gu");

/** Stores a class or attribute token and its document offsets. */
interface AttrToken {
  token: string;
  start: number;
  end: number;
}
/** Stores the component and class tokens associated with a usage site. */
interface UsageSiteContext {
  base: string;
  tokens: string[];
  elementName?: string;
}
/** Pairs a class usage with its source offsets. */
interface UsageCandidate {
  usage: ClassUsage;
  start: number;
  end: number;
}
/** Stores a class token and its optional component base. */
export interface UsageToken {
  token: string;
  base?: string;
}

/** Builds a class-usage candidate with source coordinates. */
function usageCandidate(text: string, site: UsageSiteContext, member: AttrToken): UsageCandidate {
  return {
    usage: {
      base: site.base,
      tokens: site.tokens,
      token: member.token,
      elementName: site.elementName,
      loc: spanFromOffsets(text, member.start, member.end),
    },
    start: member.start,
    end: member.end,
  };
}

/** Converts a provider class-usage diagnostic into an LSP diagnostic. */
function usageDiagnostic(
  text: string,
  candidate: UsageCandidate,
  diagnostic: ReturnType<typeof checkClassUsage>[number],
  index: CssDocIndex,
): LspDiagnostic {
  const { usage, start, end } = candidate;
  const canonical = usage.base
    ? index.deprecationOf(usage.base, usage.token)?.canonical
    : undefined;
  return {
    range: rangeOf(text, start, end),
    message: diagnostic.message,
    severity: diagnostic.severity === "error" ? 1 : 2,
    code: diagnostic.rule,
    ...(isRuleId(diagnostic.rule)
      ? { codeDescription: { href: ruleDocsUrl(diagnostic.rule) } }
      : {}),
    ...(diagnostic.rule === "deprecated-modifier" && canonical
      ? { data: { replace: canonical } }
      : {}),
  };
}

/** Extracts class and className tokens with document offsets. */
function attributeClassTokens(attrs: RegExpExecArray[], tagStart: number): AttrToken[] {
  const tokens: AttrToken[] = [];
  for (const attr of attrs) {
    if (attr[1] !== "class" && attr[1] !== "className") continue;
    const raw = attr[2] ?? attr[3] ?? "";
    const rawStart = tagStart + attr.index + attr[0].length - 1 - raw.length;
    for (const word of raw.matchAll(NON_WHITESPACE)) {
      const start = rawStart + word.index;
      tokens.push({ token: word[0], start, end: start + word[0].length });
    }
  }
  return tokens;
}

/** Stores token offsets and the value range of a class attribute. */
interface ClassAttr {
  tokens: string[];
  members: AttrToken[];
  valueStart: number;
  valueEnd: number;
}
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures the quoted value of a class or className attribute. */
const CLASS_ATTR =
  /\b(?:className|class)\s*=\s*(?:\{\s*)?(?<quote>["'])(?<value>(?:(?!\1)[\s\S])*)\1/gu as NamedRegExp<
    LocalCaptureNames["service/usage.CLASS_ATTR"]
  >;
/** Captures an opening HTML-like tag and its attributes. */
const ATTRIBUTE_USAGE_TAG =
  /<(?<name>[A-Za-z][\w-]*)(?![\w-])(?<attributes>[^<>]*?)\/?>/gu as NamedRegExp<
    LocalCaptureNames["service/usage.ATTRIBUTE_USAGE_TAG"]
  >;
/** Reuses the shared quoted HTML-attribute pattern. */
const QUOTED_ATTRIBUTE = new RegExp(HTML_QUOTED_ATTRIBUTE, "gu") as typeof HTML_QUOTED_ATTRIBUTE;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Finds modifier-like usages in attributes other than class. */
function nonClassAttributeUsages(
  text: string,
  tag: RegExpExecArray,
  attrs: RegExpExecArray[],
  context: UsageSiteContext,
  base: AttrToken,
  index: CssDocIndex,
): UsageCandidate[] {
  const results: UsageCandidate[] = [];
  for (const attr of attrs) {
    if (attr[1] === "class" || attr[1] === "className") continue;
    const token = `${attr[1]}="${attr[2] ?? attr[3] ?? ""}"`;
    if (!index.matcher.looksLikeUsage(token, base.token)) continue;
    const start = (tag.index ?? 0) + (attr.index ?? 0);
    results.push(usageCandidate(text, context, { token, start, end: start + attr[0].length }));
  }
  return results;
}

/** Builds component and modifier usages for one opening tag. */
function attributeUsagesForTag(
  text: string,
  tag: RegExpExecArray,
  index: CssDocIndex,
): UsageCandidate[] {
  const attrs = [...tag[0].matchAll(QUOTED_ATTRIBUTE)];
  const classTokens = attributeClassTokens(attrs, tag.index ?? 0);
  const base = classTokens.find((token) => index.componentForClass(token.token));
  if (!base) return [];
  const context: UsageSiteContext = {
    base: base.token,
    tokens: classTokens.map((token) => token.token),
    elementName: tag[1].toLowerCase(),
  };
  return [
    usageCandidate(text, context, base),
    ...nonClassAttributeUsages(text, tag, attrs, context, base, index),
  ];
}

/** Every `class`/`className` attribute value in the text, with per-token offsets. */
function classAttributes(text: string): ClassAttr[] {
  const attrs: ClassAttr[] = [];
  for (const m of text.matchAll(CLASS_ATTR)) {
    const value = m[2];
    const valueStart = (m.index ?? 0) + m[0].length - value.length - 1;
    const members: AttrToken[] = [];
    for (const t of value.matchAll(NON_WHITESPACE)) {
      const start = valueStart + (t.index ?? 0);
      members.push({ token: t[0], start, end: start + t[0].length });
    }
    attrs.push({
      tokens: members.map((x) => x.token),
      members,
      valueStart,
      valueEnd: valueStart + value.length,
    });
  }
  return attrs;
}

/** The class attribute containing `offset`, if the cursor is inside one's value. */
export function classAttrAt(text: string, offset: number): ClassAttr | undefined {
  return classAttributes(text).find((a) => offset >= a.valueStart && offset <= a.valueEnd);
}

/** Reports consumer usage diagnostics for one scope. */
export function usageDiagnostics(
  text: string,
  scope: ConfigScope,
  seen: Set<string>,
  severities: RuleSeverities,
): LspDiagnostic[] {
  const out: LspDiagnostic[] = [];
  const index = scope.siblingIndex ?? scope.index;
  for (const candidate of modifierUsages(text, scope)) {
    const { usage, start, end } = candidate;
    for (const diagnostic of checkClassUsage([usage], index, severities)) {
      const key = `${start}:${end}:${diagnostic.rule}:${diagnostic.message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(usageDiagnostic(text, candidate, diagnostic, index));
    }
  }
  return out;
}

/**
 * The modifier-usage candidates in a host document (against one scope), each with its source span.
 * For class conventions these are class tokens inside `class`/`className`; for the `attribute`
 * convention they are convention-matching attributes on an element that also carries a component.
 */
function modifierUsages(text: string, scope: ConfigScope): UsageCandidate[] {
  // Providers' components count as documented bases too, so a component only reachable via a
  // `providers` entry (not this scope's own auto-detected files) is still recognized.
  const usageIndex = scope.siblingIndex ?? scope.index;
  const { matcher } = usageIndex;
  if (matcher.convention.structure === "attribute") {
    return attributeUsages(text, usageIndex);
  }

  // One site per element — class tokens across `class`/`className`/`:class`/`class:name` (JSX, Vue,
  // Svelte, HTML). A documented component among the tokens turns the element into a checkable usage.
  const results: UsageCandidate[] = [];
  for (const site of scanClassUsages(text)) {
    const tokens = site.tokens.map((t) => t.token);
    const baseToken = site.tokens.find((t) => usageIndex.componentForClass(t.token));
    const base = baseToken?.token;
    if (!base) continue; // only check elements that carry a documented component of this scope
    const context: UsageSiteContext = { base, tokens, elementName: site.elementName };
    results.push(usageCandidate(text, context, baseToken));
    for (const member of site.tokens) {
      if (matcher.usageKind(member.token, base) === undefined) continue;
      results.push(usageCandidate(text, context, member));
    }
  }
  return results;
}

/** Collects indexed attribute usages from every matching tag. */
function attributeUsages(text: string, index: CssDocIndex): UsageCandidate[] {
  return [...text.matchAll(ATTRIBUTE_USAGE_TAG)].flatMap((tag) =>
    attributeUsagesForTag(text, tag, index),
  );
}

/** The class tokens of the usage site under `offset` — for completion in `clsx(…)` / `:class` /
 *  `class:name`, where the cursor sits in a string that isn't a `class="…"` attribute. */
export function usageSiteAt(text: string, offset: number): string[] | undefined {
  for (const site of scanClassUsages(text)) {
    if (site.tokens.length === 0) continue;
    const min = Math.min(...site.tokens.map((t) => t.start));
    const max = Math.max(...site.tokens.map((t) => t.end));
    if (offset >= min && offset <= max) return site.tokens.map((t) => t.token);
  }
  return undefined;
}

/**
 * The class-usage token under `offset` — covers `class`/`className`, `clsx(…)` and similar helpers,
 * Vue `:class`, and Svelte `class:name`, via the same scanner the usage diagnostics use.
 */
export function usageTokenAt(
  text: string,
  offset: number,
  scopes: ConfigScope[],
): UsageToken | undefined {
  for (const site of scanClassUsages(text)) {
    const member = site.tokens.find((m) => offset >= m.start && offset <= m.end);
    if (member) {
      const base = site.tokens
        .map((t) => t.token)
        .find((t) => scopes.some((s) => s.index.componentForClass(t)));
      return { token: member.token, base };
    }
  }
  return undefined;
}
