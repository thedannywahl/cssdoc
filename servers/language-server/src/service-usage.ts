import type { ClassUsage, CssDocIndex } from "@cssdoc/index";
import type { checkClassUsage } from "@cssdoc/providers";
import { HTML_QUOTED_ATTRIBUTE, NON_WHITESPACE_RUN, type NamedRegExp } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import type { LspDiagnostic } from "./service-types.ts";
import { rangeOf, spanFromOffsets } from "./service-utils.ts";

const NON_WHITESPACE = new RegExp(NON_WHITESPACE_RUN, "gu");

/** Stores a class or attribute token and its document offsets. */
interface AttrToken {
  token: string;
  start: number;
  end: number;
}
/** Stores the component and class tokens associated with a usage site. */
export interface UsageSiteContext {
  base: string;
  tokens: string[];
  elementName?: string;
}
/** Pairs a class usage with its source offsets. */
export interface UsageCandidate {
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
export function usageCandidate(
  text: string,
  site: UsageSiteContext,
  member: AttrToken,
): UsageCandidate {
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
export function usageDiagnostic(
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
    LocalCaptureNames["service-usage.CLASS_ATTR"]
  >;
/** Captures an opening HTML-like tag and its attributes. */
export const ATTRIBUTE_USAGE_TAG =
  /<(?<name>[A-Za-z][\w-]*)(?![\w-])(?<attributes>[^<>]*?)\/?>/gu as NamedRegExp<
    LocalCaptureNames["service-usage.ATTRIBUTE_USAGE_TAG"]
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
export function attributeUsagesForTag(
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
