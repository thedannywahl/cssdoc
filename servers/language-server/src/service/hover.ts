import { CssDocConfiguration, parseDocComment, splitModifierArg } from "@cssdoc/core";
import type { CssDocIndex } from "@cssdoc/index";
import { hoverForCustomBlock, selectorDefines, type HoverPresentation } from "@cssdoc/providers";
import { COMMENT_END_TEXT, DOC_COMMENT_START_TEXT, type NamedRegExp } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import { isAuthoringPosition } from "./completions.ts";
import { baseComponentInSelector, cssClassAttrSelectorAt } from "./selectors.ts";
import type { LspHover } from "./types.ts";

/** Matches complete JSDoc-style comments in document text. */
const DOC_COMMENT: RegExp = /\/\*\*[\s\S]*?\*\//gu;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures annotation reference numbers in comments. */
const ANNOTATION_REF = /@ref\s+(?<number>\d+)\.?/gu as NamedRegExp<
  LocalCaptureNames["service/hover.ANNOTATION_REF"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Returns a required named capture or throws when it did not participate. */
function requiredCapture(value: string | undefined): string {
  if (value === undefined) {
    throw new Error("A required language-service regex capture did not participate");
  }
  return value;
}

/** Resolves an annotation reference within one comment. */
function refHoverInComment(
  raw: string,
  offset: number,
  configuration: CssDocConfiguration | undefined,
  presentation: HoverPresentation,
): LspHover | undefined {
  const doc = parseDocComment(raw, configuration ?? new CssDocConfiguration());
  const { annotations } = doc;
  /* oxlint-disable typescript/no-unsafe-type-assertion -- The fresh matcher retains the native capture contract. */
  const pattern = new RegExp(ANNOTATION_REF) as typeof ANNOTATION_REF;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  for (let ref = pattern.exec(raw); ref; ref = pattern.exec(raw)) {
    if (offset < ref.index || offset > ref.index + ref[0].length) continue;
    const value = Number(requiredCapture(ref.groups.number));
    const annotation = annotations.get(value);
    if (!annotation) return undefined;
    return {
      contents: `${presentation === "vscode" ? "$(symbol-numeric) " : ""}@ref ${value}\n\n${annotation}`,
    };
  }
  return undefined;
}

/** Hover for `@ref` inside a doc comment, resolved against local annotations. */
export function refHoverAt(
  text: string,
  offset: number,
  configuration?: CssDocConfiguration,
  presentation: HoverPresentation = "vscode",
): LspHover | undefined {
  const comments = text.matchAll(DOC_COMMENT);
  for (const block of comments) {
    const start = block.index ?? 0;
    const end = start + block[0].length;
    if (offset < start || offset > end) continue;
    const hover = refHoverInComment(block[0], offset - start, configuration, presentation);
    if (hover) return hover;
  }
  return undefined;
}

/** Hover over a typed custom block in the enclosing doc comment. */
function customBlockHoverAt(
  text: string,
  offset: number,
  configuration: CssDocConfiguration,
): LspHover | undefined {
  const start = text.lastIndexOf(DOC_COMMENT_START_TEXT, offset);
  if (start === -1 || start <= text.lastIndexOf(COMMENT_END_TEXT, offset)) return undefined;
  const end = text.indexOf(COMMENT_END_TEXT, offset);
  const comment = text.slice(start, end === -1 ? text.length : end + COMMENT_END_TEXT.length);
  return hoverForCustomBlock(comment, offset - start, configuration);
}

/** Resolve doc-comment hovers in their appropriate authoring context. */
export function authorCommentHover(
  text: string,
  offset: number,
  path: string | undefined,
  languageId: string | undefined,
  configuration: CssDocConfiguration | undefined,
  presentation: HoverPresentation,
): LspHover | undefined {
  const ref = refHoverAt(text, offset, configuration, presentation);
  if (ref || !isAuthoringPosition(text, offset, path, languageId)) return ref;
  return customBlockHoverAt(text, offset, configuration ?? new CssDocConfiguration());
}

/**
 * Restore every masked interpolation in generated content (a hover card). Unlike {@link unmask}, which
 * targets one known token, this rewrites all of them: the projection only differs from the source
 * inside `${…}` masks, so any identifier token in `projected` that doesn't match `source` at the same
 * offset was masked, and the equal-length source slice is its original form (e.g. `aaaaalert` →
 * `${p}alert`). No-op for a real stylesheet, where `source === projected`.
 */
export function unmaskContent(content: string, projected: string, source: string): string {
  if (source === projected) return content;
  const IDENTIFIER: RegExp = /[A-Za-z_][\w-]*/gu;
  let out = content;
  const done = new Set<string>();
  for (const m of projected.matchAll(IDENTIFIER)) {
    const token = m[0];
    if (done.has(token)) continue;
    const original = source.slice(m.index, m.index + token.length);
    if (original !== token) {
      done.add(token);
      out = out.split(token).join(original);
    }
  }
  return out;
}

/** Finds an attribute-family modifier hover. */
export function attributeFamilyHover(
  text: string,
  offset: number,
  index: CssDocIndex,
  card: (base: string, token: string, index: CssDocIndex) => LspHover | undefined,
): LspHover | undefined {
  const attr = cssClassAttrSelectorAt(text, offset);
  if (!attr) return undefined;
  const base = baseComponentInSelector(text, attr.start, index);
  const entry = base ? index.componentForClass(base) : undefined;
  if (!base || !entry) return undefined;
  const selector = `[class${attr.op}="${attr.value}"]`;
  const modifier = entry.modifiers.find((item) =>
    selectorDefines(selector, item.selector ?? `.${item.name}`),
  );
  const name = modifier?.selector ? splitModifierArg(modifier.selector).name : modifier?.name;
  return name ? card(base, name, index) : undefined;
}
