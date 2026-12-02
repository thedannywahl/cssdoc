/**
 * The editor-agnostic language service: given document text and a position, it answers completion,
 * hover, definition, diagnostics, and code-action requests over the documented CSS surface, using
 * `@cssdoc/providers` and a prebuilt `@cssdoc/index`. It uses plain LSP-shaped types (no
 * `vscode-languageserver` import), so it is fully unit-testable; `server.ts` wires it to a connection.
 *
 * @module
 */
import { isAbsolute, relative, sep } from "node:path";

import {
  CssDocConfiguration,
  type CssPropertyDeclared,
  type ExampleFilter,
  parseDocComment,
  splitModifierArg,
} from "@cssdoc/core";
import {
  type CssDialect,
  type CssParse,
  dialectForFilename,
  resolveParser,
} from "@cssdoc/dialects";
import {
  type EmbeddedHost,
  detectEmbeddedHost,
  extractCssBlocks,
  projectCss,
  projectionDialect,
  scanClassUsages,
} from "@cssdoc/embedded";
import {
  type ClassUsage,
  type CssDocIndex,
  type CssValueSites,
  type ReferenceLookup,
  type SourceSpan,
  createIndex,
  cssValueSites,
} from "@cssdoc/index";
import { lintIndexedCssDocs } from "@cssdoc/lint-core";
import {
  DEFAULT_RULE_SEVERITIES,
  type Diagnostic,
  type HoverDetail,
  type HoverPresentation,
  type HoverReferenceContext,
  type HoverSectionOrder,
  type HoverSections,
  type NamingRules,
  type ResolvedNaming,
  type RuleOptions,
  type RuleSeverities,
  type RuleSeveritiesByTag,
  checkClassUsage,
  completeClasses,
  completeCustomProperties,
  completeDirectiveTags,
  definitionForClass,
  definitionForCustomProperty,
  hoverForClass,
  hoverForCustomProperty,
  highlightDirectives,
  highlightDocComment,
  releaseStageCompletions,
  resolveNaming,
  selectorDefines,
} from "@cssdoc/providers";
import {
  type NamedRegExp,
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  HTML_QUOTED_ATTRIBUTE,
  LINE_ENDING as REGEX_LINE_ENDING,
  NON_WHITESPACE_RUN,
  COMMENT_END_TEXT,
  DOC_COMMENT_START_TEXT,
  DOT_CHAR,
} from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";

/** Matches line endings when splitting semantic-token comment lines. */
const SEMANTIC_TOKENS_LINE_ENDING: RegExp = REGEX_LINE_ENDING;

/** Language ids handled as CSS (the value/hygiene checks run on these). */
const CSS_LANGUAGES = new Set(["css", "scss", "less", "postcss"]);
/** Checks whether a path resolves within a workspace root. */
const containsPath = (root: string, path: string): boolean => {
  const rel = relative(root, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};
/** Matches complete JSDoc-style comments in document text. */
const DOC_COMMENT: RegExp = /\/\*\*[\s\S]*?\*\//gu;
/** Matches complete or unterminated doc comments for highlighting. */
const SEMANTIC_DOC_COMMENT: RegExp = /\/\*\*[\s\S]*?(?:\*\/|$)/gu;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures annotation reference numbers in comments. */
const ANNOTATION_REF = /@ref\s+(?<number>\d+)\.?/gu as NamedRegExp<
  LocalCaptureNames["service.ANNOTATION_REF"]
>;
/** Matches class tokens separated by whitespace. */
const NON_WHITESPACE = new RegExp(NON_WHITESPACE_RUN, "gu");
/** Recognizes a partially typed documentation tag at the cursor. */
const COMPLETION_TAG = /(?:^|[\s*])@[\w-]*$/u;
/** Captures the typed suffix of a documentation tag name. */
const COMPLETION_TAG_SUFFIX = /^[\w-]*/u;
/** Recognizes a release-stage value at the cursor. */
const RELEASE_STAGE_VALUE = /@stage[ \t]+[\w-]*$/u;
/** Captures a partially typed custom property inside var(). */
const COMPLETION_VAR = /var\(\s*(?<name>--[\w-]*)$/u as NamedRegExp<
  LocalCaptureNames["service.COMPLETION_VAR"]
>;
/** Captures a documentation tag name and its inline value. */
const SEMANTIC_TAG =
  /@(?<name>[\w-]+)(?:\s+(?<text>\S(?:[^*]*?[^\s*])?))?(?=\s*(?:\*|$))/gu as NamedRegExp<
    LocalCaptureNames["service.SEMANTIC_TAG"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Map an editor `languageId` to an embedded host, for docs whose path extension isn't decisive. */
const hostForLanguageId = (languageId?: string): EmbeddedHost | undefined => {
  switch (languageId) {
    case "javascript":
    case "javascriptreact":
    case "typescript":
    case "typescriptreact":
      return "js";
    case "html":
    case "vue":
    case "svelte":
    case "astro":
      return "html";
    case "markdown":
    case "mdx":
      return "markdown";
    default:
      return undefined;
  }
};

/** A 0-based LSP position. */
export interface LspPosition {
  /** Zero-based line number. */
  line: number;
  /** Zero-based UTF-16 code-unit offset within the line. */
  character: number;
}
/** An LSP range. */
export interface LspRange {
  /** Inclusive start position. */
  start: LspPosition;
  /** Exclusive end position. */
  end: LspPosition;
}
/** A completion item. */
export interface LspCompletion {
  /** Label shown in the completion list. */
  label: string;
  /** LSP completion kind, when known. */
  kind?: 14;
  /** Additional completion detail, when available. */
  detail?: string;
  /** Documentation shown with the completion, when available. */
  documentation?: string;
  /** Whether the suggested item is deprecated. */
  deprecated?: boolean;
  /** Text used to order the completion, when supplied. */
  sortText?: string;
  /** Text and range to replace when the completion is accepted. */
  textEdit?: {
    /** Range replaced by the completion. */
    range: LspRange;
    /** Text inserted in place of the range. */
    newText: string;
  };
}
/** Hover content. */
export interface LspHover {
  /** Markdown content shown on hover. */
  contents: string;
}
/** A definition location (uri from the index's file). */
export interface LspLocation {
  /** Document URI, when available from the index. */
  uri?: string;
  /** Range of the definition. */
  range: LspRange;
}
/** A diagnostic; `data.replace` carries a quick-fix replacement when available. */
export interface LspDiagnostic {
  /** Range where the issue was found. */
  range: LspRange;
  /** Human-readable issue description. */
  message: string;
  /** LSP severity: 1 for an error, 2 for a warning. */
  severity: 1 | 2;
  /** Rule identifier, when available. */
  code?: string;
  /** Additional data used to create a quick fix. */
  data?: {
    /** Replacement text for the diagnostic range, when a fix is available. */
    replace?: string;
  };
}
/** A code action (a single-edit quick fix). */
export interface LspCodeAction {
  /** Label shown for the action. */
  title: string;
  /** Edit applied to the current document. */
  edit: {
    /** Range replaced by the edit. */
    range: LspRange;
    /** Replacement text. */
    newText: string;
  };
}
/** A semantic token: position, length, token type, and modifiers. */
interface LspSemanticToken {
  /** Zero-based line number. */
  line: number;
  /** Zero-based UTF-16 code-unit offset within the line. */
  startCharacter: number;
  /** Token length in UTF-16 code units. */
  length: number;
  /** Token type index in the server's legend. */
  tokenType: number;
  /** Bit set of modifier indexes in the server's legend. */
  tokenModifiers: number;
}
/** An inlay hint: label and position in the document. */
interface LspInlayHint {
  /** Position where the hint appears. */
  position: LspPosition;
  /** Label displayed for the hint. */
  label: string;
  /** LSP hint kind: 1 for type, 2 for parameter. */
  kind?: 1 | 2; // 1 = type, 2 = parameter
  /** Additional information shown on hover, when available. */
  tooltip?: string;
}

/** Aliases a syntax highlight produced for a documentation comment. */
type DocHighlight = ReturnType<typeof highlightDocComment>[number];

/** Maps semantic token roles to their LSP legend indexes. */
const SEMANTIC_TYPES = { keyword: 0, variable: 1, type: 2, comment: 3, decorator: 4 };
/** Maps semantic token modifiers to their LSP legend bit indexes. */
const SEMANTIC_MODIFIERS = { deprecated: 0, modification: 1, optional: 2 };

/** Returns a required named capture or throws when it did not participate. */
function requiredCapture(value: string | undefined): string {
  if (value === undefined) {
    throw new Error("A required language-service regex capture did not participate");
  }
  return value;
}

/** Builds semantic token modifier bits for a documentation tag. */
function semanticModifierFlags(tagName: string): number {
  let flags = 0;
  if (tagName === "deprecated") flags |= 1 << SEMANTIC_MODIFIERS.deprecated;
  if (tagName === "modifier") flags |= 1 << SEMANTIC_MODIFIERS.modification;
  if (tagName.startsWith("css")) flags |= 1 << SEMANTIC_MODIFIERS.optional;
  return flags;
}

/** Maps a comment highlight role to its semantic token type. */
function semanticHighlightType(role: DocHighlight["role"]): number {
  switch (role) {
    case "inlineTag":
    case "structureAtRule":
      return SEMANTIC_TYPES.decorator;
    case "inlineContent":
    case "argument":
    case "property":
    case "structureSelector":
      return SEMANTIC_TYPES.variable;
    case "markdown":
      return SEMANTIC_TYPES.comment;
    default:
      return SEMANTIC_TYPES.keyword;
  }
}

/** Maps a comment highlight to semantic token modifier bits. */
function semanticHighlightModifiers(highlight: DocHighlight): number {
  if (highlight.role !== "argument") return 0;
  if (highlight.tag === "modifier") return 1 << SEMANTIC_MODIFIERS.modification;
  return highlight.tag.startsWith("css") ? 1 << SEMANTIC_MODIFIERS.optional : 0;
}

/** Converts one documentation highlight into an LSP semantic token. */
function semanticHighlightToken(
  text: string,
  blockStart: number,
  highlight: DocHighlight,
): LspSemanticToken | undefined {
  if (highlight.role === "code") return undefined;
  const isTag = highlight.role === "inlineTag";
  const position = positionAt(text, blockStart + highlight.start + (isTag ? 1 : 0));
  return {
    line: position.line,
    startCharacter: position.character,
    length: highlight.end - highlight.start - (isTag ? 1 : 0),
    tokenType: semanticHighlightType(highlight.role),
    tokenModifiers: semanticHighlightModifiers(highlight),
  };
}

/** Creates semantic tokens for unhighlighted content within a tag value. */
function semanticValueTokens(
  text: string,
  blockStart: number,
  valueStart: number,
  valueEnd: number,
  flags: number,
  highlights: DocHighlight[],
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  let cursor = valueStart;
  const blockers = highlights.filter(
    (item) => item.role !== "blockTag" && item.start < valueEnd && item.end > valueStart,
  );
  for (const blocker of [...blockers, { start: valueEnd, end: valueEnd }]) {
    const end = Math.min(valueEnd, blocker.start);
    if (end > cursor) {
      const position = positionAt(text, blockStart + cursor);
      tokens.push({
        line: position.line,
        startCharacter: position.character,
        length: end - cursor,
        tokenType: SEMANTIC_TYPES.variable,
        tokenModifiers: flags,
      });
    }
    cursor = Math.max(cursor, blocker.end);
  }
  return tokens;
}

/** Creates semantic tokens for a block tag and its value. */
function semanticBlockTagTokens(
  text: string,
  blockText: string,
  blockStart: number,
  highlight: DocHighlight,
  highlights: DocHighlight[],
): LspSemanticToken[] {
  const line = blockText.slice(highlight.start).split(SEMANTIC_TOKENS_LINE_ENDING, 1)[0];
  SEMANTIC_TAG.lastIndex = 0;
  const match = SEMANTIC_TAG.exec(line);
  SEMANTIC_TAG.lastIndex = 0;
  if (!match || match.index !== 0) return [];
  const tagName = requiredCapture(match.groups.name);
  const tagValue = match.groups.text;
  const position = positionAt(text, blockStart + highlight.start + 1);
  const tokens: LspSemanticToken[] = [
    {
      line: position.line,
      startCharacter: position.character,
      length: tagName.length,
      tokenType: SEMANTIC_TYPES.decorator,
      tokenModifiers: 0,
    },
  ];
  if (tagValue) {
    const start = highlight.start + match[0].indexOf(tagValue, tagName.length + 1);
    tokens.push(
      ...semanticValueTokens(
        text,
        blockStart,
        start,
        start + Math.min(tagValue.length, 50),
        semanticModifierFlags(tagName),
        highlights,
      ),
    );
  }
  return tokens;
}

/** Converts cssdoc directive highlights into semantic tokens. */
function semanticDirectiveTokens(text: string, projected: string): LspSemanticToken[] {
  return highlightDirectives(projected, true).flatMap((directive) =>
    semanticDirectiveRange(text, directive),
  );
}

/** Splits a directive highlight into line-relative semantic tokens. */
function semanticDirectiveRange(
  text: string,
  directive: ReturnType<typeof highlightDirectives>[number],
): LspSemanticToken[] {
  const tokenType = semanticDirectiveType(directive.role);
  const tokens: LspSemanticToken[] = [];
  for (let cursor = directive.start; cursor < directive.end;) {
    const newline = text.indexOf("\n", cursor);
    const end = newline === -1 ? directive.end : Math.min(newline, directive.end);
    const position = positionAt(text, cursor);
    const length = end - cursor - (end > cursor && text[end - 1] === "\r" ? 1 : 0);
    if (length > 0) {
      tokens.push({
        line: position.line,
        startCharacter: position.character,
        length,
        tokenType,
        tokenModifiers: 0,
      });
    }
    cursor = end + 1;
  }
  return tokens;
}

/** Maps directive highlight roles to their semantic token categories. */
function semanticDirectiveType(
  role: ReturnType<typeof highlightDirectives>[number]["role"],
): number {
  if (role === "directive") return SEMANTIC_TYPES.keyword;
  return role === "directiveTag" ? SEMANTIC_TYPES.decorator : SEMANTIC_TYPES.variable;
}

/** Converts all highlights in one comment into semantic tokens. */
function semanticCommentTokens(
  text: string,
  blockText: string,
  blockStart: number,
  configuration: CssDocConfiguration | undefined,
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  const highlights = highlightDocComment(blockText, configuration);
  for (const highlight of highlights) {
    if (highlight.role === "blockTag") {
      tokens.push(...semanticBlockTagTokens(text, blockText, blockStart, highlight, highlights));
      continue;
    }
    const token = semanticHighlightToken(text, blockStart, highlight);
    if (token) tokens.push(token);
  }
  return tokens;
}

/** Collects semantic tokens from every doc comment in a document. */
function semanticDocCommentTokens(
  text: string,
  projected: string,
  configuration: CssDocConfiguration | undefined,
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  for (const block of projected.matchAll(SEMANTIC_DOC_COMMENT)) {
    tokens.push(...semanticCommentTokens(text, block[0], block.index ?? 0, configuration));
  }
  return tokens;
}

/** Builds an inlay tooltip from custom-property metadata. */
function propertyHintTooltip(property: CssPropertyDeclared, record: string): string {
  const parts = [`Property: ${property.name}`, `Declared in: ${record}`];
  if (property.description) parts.push(`Description: ${property.description}`);
  if (property.defaultValue) parts.push(`Default: ${property.defaultValue}`);
  if (property.inherits !== undefined) parts.push(`Inherits: ${property.inherits ? "yes" : "no"}`);
  return parts.join("\n");
}

/** Converts a zero-based LSP position into a document offset. */
function offsetAt(text: string, position: LspPosition): number {
  const lines = text.split("\n");
  let offset = 0;
  for (let i = 0; i < position.line && i < lines.length; i++) offset += lines[i].length + 1;
  return offset + position.character;
}

/** Converts a document offset into a zero-based LSP position. */
function positionAt(text: string, offset: number): LspPosition {
  const LINE_ENDING: RegExp = new RegExp(REGEX_LINE_ENDING, "gu");
  const upto = text.slice(0, offset).split(LINE_ENDING);
  return { line: upto.length - 1, character: upto.at(-1)!.length };
}

/** Builds an LSP range from document offsets. */
function rangeOf(text: string, start: number, end: number): LspRange {
  return { start: positionAt(text, start), end: positionAt(text, end) };
}

/** Builds a one-based source span from document offsets. */
function spanFromOffsets(text: string, start: number, end: number): SourceSpan {
  const s = positionAt(text, start);
  const e = positionAt(text, end);
  return {
    start: { line: s.line + 1, column: s.character + 1 },
    end: { line: e.line + 1, column: e.character + 1 },
  };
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
function refHoverAt(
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

/** Builds a CSS index and falls back to an empty index on parse failure. */
function safeCreateIndex(text: string, options: Parameters<typeof createIndex>[1]): CssDocIndex {
  try {
    return createIndex(text, options);
  } catch {
    return createIndex("", options);
  }
}

/**
 * Restore a masked interpolation in a diagnostic message. `projected` is the CSS the linter saw
 * (interpolations blanked to filler); `source` is the original document. Since the projection is
 * character-for-character with the source, the token at `projected.indexOf(maskedName)` occupies the
 * same offsets in `source`, where it still reads `${…}`. No-op when there's nothing masked (direct CSS,
 * or the token isn't found).
 */
function unmask(
  message: string,
  maskedName: string | undefined,
  projected: string,
  source: string,
): string {
  if (!maskedName || source === projected) return message;
  const at = projected.indexOf(maskedName);
  if (at === -1) return message;
  const original = source.slice(at, at + maskedName.length);
  return original === maskedName ? message : message.split(maskedName).join(original);
}

/**
 * Restore every masked interpolation in generated content (a hover card). Unlike {@link unmask}, which
 * targets one known token, this rewrites all of them: the projection only differs from the source
 * inside `${…}` masks, so any identifier token in `projected` that doesn't match `source` at the same
 * offset was masked, and the equal-length source slice is its original form (e.g. `aaaaalert` →
 * `${p}alert`). No-op for a real stylesheet, where `source === projected`.
 */
function unmaskContent(content: string, projected: string, source: string): string {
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

/** Convert a 1-based PostCSS {@link SourceSpan} to a 0-based LSP range. */
function spanToRange(span: SourceSpan): LspRange {
  return {
    start: {
      line: Math.max(0, span.start.line - 1),
      character: Math.max(0, span.start.column - 1),
    },
    end: { line: Math.max(0, span.end.line - 1), character: Math.max(0, span.end.column - 1) },
  };
}

/** Translates a shared lint diagnostic back to the editor's source coordinates. */
function authoringDiagnostic(d: Diagnostic, text: string, source: string): LspDiagnostic {
  return {
    range: d.span
      ? spanToRange(d.span)
      : { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } },
    message: unmask(d.message, d.data?.maskedName, text, source),
    severity: d.severity === "error" ? 1 : 2,
    code: d.rule,
  };
}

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
interface UsageToken {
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
    LocalCaptureNames["service.CLASS_ATTR"]
  >;
/** Captures an opening HTML-like tag and its attributes. */
const ATTRIBUTE_USAGE_TAG =
  /<(?<name>[A-Za-z][\w-]*)(?![\w-])(?<attributes>[^<>]*?)\/?>/gu as NamedRegExp<
    LocalCaptureNames["service.ATTRIBUTE_USAGE_TAG"]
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

/** The `--custom-property` under `offset`, if any. */
function propertyAt(
  text: string,
  offset: number,
): { name: string; start: number; end: number } | undefined {
  const CUSTOM_PROPERTY: RegExp = /--[\w-]+/gu;
  for (const m of text.matchAll(CUSTOM_PROPERTY)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (offset >= start && offset <= end) return { name: m[0], start, end };
  }
  return undefined;
}

/** The class attribute containing `offset`, if the cursor is inside one's value. */
function classAttrAt(text: string, offset: number): ClassAttr | undefined {
  return classAttributes(text).find((a) => offset >= a.valueStart && offset <= a.valueEnd);
}

/** Removes one leading class-selector dot. */
const stripLeadingDot = (s: string): string => (s.startsWith(DOT_CHAR) ? s.slice(1) : s);
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures CSS class selector names while excluding decimal fragments. */
const CSS_CLASS_TOKEN = /(?<!\d)\.(?<name>[\w\-]+)/gu as NamedRegExp<
  LocalCaptureNames["service.CSS_CLASS_TOKEN"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** The CSS class name under `offset` in a stylesheet — a `.name` selector token — else undefined. The
 *  `(?<!\d)` guard keeps decimals like `0.5em` from looking like a `.5em` class. */
function cssClassTokenAt(text: string, offset: number): string | undefined {
  for (const m of text.matchAll(CSS_CLASS_TOKEN)) {
    const dot = m.index ?? 0;
    if (offset >= dot && offset <= dot + m[0].length) return m[1];
  }
  return undefined;
}

/** Resolve a bare CSS class token to the component that owns it: its base, a modifier, or a member. */
function resolveCssClass(
  token: string,
  index: CssDocIndex,
): { base: string; token: string } | undefined {
  if (index.componentForClass(token)) return { base: token, token };
  const modOwner = index.entries.find((e) => index.isModifier(stripLeadingDot(e.className), token));
  if (modOwner) return { base: stripLeadingDot(modOwner.className), token };
  // A part/element/state selector — attribute it to the component whose base is the longest prefix.
  const owner = index.entries
    .filter((e) => token.startsWith(stripLeadingDot(e.className)))
    .toSorted(
      (a, b) => stripLeadingDot(b.className).length - stripLeadingDot(a.className).length,
    )[0];
  return owner === undefined ? undefined : { base: stripLeadingDot(owner.className), token };
}
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Reuses the shared class-attribute selector pattern. */
const CLASS_ATTR_SELECTOR = new RegExp(
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  "gu",
) as typeof CSS_CLASS_ATTRIBUTE_SELECTOR;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** The `[class OP="value"]` attribute selector under `offset` (its operator, value, and start), if any. */
function cssClassAttrSelectorAt(
  text: string,
  offset: number,
): { op: string; value: string; start: number } | undefined {
  for (const m of text.matchAll(CLASS_ATTR_SELECTOR)) {
    if (m[4] !== undefined) continue;
    const start = m.index ?? 0;
    if (offset >= start && offset <= start + m[0].length) {
      return { op: m[1], value: m[2] ?? m[3] ?? "", start };
    }
  }
  return undefined;
}

/** The first documented component class in the selector segment ending at `before` (its base class). */
function baseComponentInSelector(
  text: string,
  before: number,
  index: CssDocIndex,
): string | undefined {
  const boundary = Math.max(
    text.lastIndexOf("{", before),
    text.lastIndexOf("}", before),
    text.lastIndexOf(";", before),
    text.lastIndexOf(",", before),
    text.lastIndexOf("\n", before),
  );
  const segment = text.slice(boundary + 1, before);
  for (const m of segment.matchAll(CSS_CLASS_TOKEN)) {
    if (index.componentForClass(m[1])) return m[1];
  }
  return undefined;
}

/** Derives a sibling record name from a token and component prefix. */
function siblingNameFromToken(
  token: string,
  className: string,
  componentName: string | undefined,
): string | undefined {
  const own = stripLeadingDot(className);
  const prefix =
    componentName && own.endsWith(componentName)
      ? own.slice(0, own.length - componentName.length)
      : "";
  if (prefix === "" || !token.startsWith(prefix)) return undefined;
  return token.slice(prefix.length);
}

/** Finds the projected base class for a named sibling component. */
function projectSiblingClass(name: string, project: CssDocIndex): string | undefined {
  const target = project.entries.find((entry) => entry.kind === "component" && entry.name === name);
  return target?.className ? stripLeadingDot(target.className) : undefined;
}

/**
 * A class token that isn't a member of `perFile`'s component but names a sibling component in `project`
 * — mask-aware: the reference wears this file's own prefix (e.g. the projected `aaaa` for `${p}`), so
 * stripping it should leave a known component name. Returns that sibling's own base class (in `project`).
 */
function siblingComponentClass(
  token: string,
  perFile: CssDocIndex,
  project: CssDocIndex,
): string | undefined {
  for (const e of perFile.entries) {
    if (e.kind !== "component" || !e.className) continue;
    const name = siblingNameFromToken(token, e.className, e.name);
    if (name === undefined) continue;
    const targetClass = projectSiblingClass(name, project);
    if (targetClass) return targetClass;
  }
  return undefined;
}

/**
 * One config scope: a documented-CSS index plus the `cssdoc.json` settings that govern it. A workspace
 * may have several (e.g. a monorepo with a `cssdoc.json` per package, each with its own convention).
 */
export interface ConfigScope {
  /** The directory of the governing `cssdoc.json` (`""` for the default/no-config scope). */
  dir: string;
  /** Workspace folder containing this scope, when one was provided by the client. */
  workspaceRoot?: string;
  /** Whether this scope has no governing project and must use the current document alone. */
  perFileOnly?: boolean;
  /** The configuration (for rebuilding a CSS-doc index from unsaved editor text). */
  configuration?: CssDocConfiguration;
  index: CssDocIndex;
  /** Source indexes retaining each file’s URI and local spans, loaded only for definition requests. */
  definitionIndexes?: () => Iterable<CssDocIndex>;
  /**
   * The index used for sibling/cross-component recognition — this scope's own records plus any declared
   * `providers`' components. Defaults to {@link ConfigScope.index}. (Kept separate from `index` so the
   * value graph for `var()` resolution stays on the real, span-carrying scope index.)
   */
  siblingIndex?: CssDocIndex;
  /** Source-aware project context for an open document's authoring diagnostics. */
  lintContext?: (
    path: string | undefined,
    source: string,
    index: CssDocIndex,
  ) => { siblingIndex: CssDocIndex; referenceLookup: ReferenceLookup; complete: boolean };
  /** Project-aware destinations and original scopes for hover references. */
  hoverReferences?: () => HoverReferenceContext;
  /** Whether configured provider records are complete enough to report definitive misses. */
  providerScopeComplete?: boolean;
  /** A provider component's doc-page URL, from its `baseHref` (for cross-links). */
  providerHref?: (className: string) => string | undefined;
  severities: RuleSeverities;
  /** Resolve rule severities for a document path, including file overrides. */
  severitiesForFile?: (path: string) => RuleSeverities;
  /** Resolve tag-scoped rule severities for a document path. */
  tagSeveritiesForFile?: (path: string) => RuleSeveritiesByTag;
  /** Tag-scoped rule severities when no document path is available. */
  tagSeverities?: RuleSeveritiesByTag;
  ruleOptions?: RuleOptions;
  /** Resolve lint-only policies for a document path, including file overrides. */
  lintPolicyForFile?: (path: string) => {
    ruleOptions: RuleOptions;
    naming: ResolvedNaming;
  };
  membership?: NonNullable<RuleOptions["membership"]>;
  naming: ResolvedNaming;
  /** Class names exempt from the `structure-unknown-selector` rule. */
  structureIgnore?: readonly string[];
}

/** Selects file-specific global rule settings, falling back to the scope defaults. */
function severitiesForPath(scope: ConfigScope, path?: string): RuleSeverities {
  return path ? (scope.severitiesForFile?.(path) ?? scope.severities) : scope.severities;
}

/** Selects file-specific tag rule settings when a document path is available. */
function tagSeveritiesForPath(scope: ConfigScope, path?: string): RuleSeveritiesByTag | undefined {
  return path ? scope.tagSeveritiesForFile?.(path) : scope.tagSeverities;
}

/** Selects lint-only file policies while retaining the project membership policy. */
function lintPolicyForPath(scope: ConfigScope, path?: string) {
  const policy = path ? scope.lintPolicyForFile?.(path) : undefined;
  return {
    naming: policy?.naming ?? scope.naming,
    structureIgnore: policy ? policy.ruleOptions.structureIgnore : scope.structureIgnore,
    ruleOptions: {
      ...(policy?.ruleOptions ?? scope.ruleOptions),
      ...(scope.membership ? { membership: scope.membership } : {}),
    },
  };
}

/** Convert recoverable CSS syntax errors into editor diagnostics; propagate unexpected failures. */
function cssParserDiagnostic(error: unknown): LspDiagnostic {
  if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
  const line = "line" in error && typeof error.line === "number" ? Math.max(0, error.line - 1) : 0;
  const character =
    "column" in error && typeof error.column === "number" ? Math.max(0, error.column - 1) : 0;
  return {
    range: { start: { line, character }, end: { line, character } },
    message: error.message,
    severity: 1,
    code: "cssdoc-parser",
  };
}

/** The language service. Construct with the component index (rebuild it when the CSS changes). */
export class CssDocLanguageService {
  private scopes: ConfigScope[];
  private readonly documentIndexes = new Map<
    string,
    | {
        text: string;
        dialect: CssDialect;
        configuration: CssDocConfiguration | undefined;
        index: CssDocIndex;
        valueSites: CssValueSites;
      }
    | undefined
  >();
  private readonly outsideWorkspace: ConfigScope = {
    dir: "",
    perFileOnly: true,
    index: createIndex(""),
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
  };
  /** How much a component hover card shows (`cssdoc.hover.detail`). */
  private hoverDetail: HoverDetail = "full";
  /** Per-section visibility for the `custom` hover detail (`cssdoc.hover.sections`). */
  private hoverSections: HoverSections = {};
  /** Section render order for the component hover card (`cssdoc.hover.sectionOrder`). */
  private hoverSectionOrder: HoverSectionOrder | undefined;
  private hoverPresentation: HoverPresentation = "vscode";

  constructor(index: CssDocIndex, severities: RuleSeverities = DEFAULT_RULE_SEVERITIES) {
    this.scopes = [{ dir: "", index, severities, naming: {}, ruleOptions: undefined }];
  }

  /** Enables document-index reuse while a document is open. */
  openDocument(path: string): void {
    this.documentIndexes.set(path, undefined);
  }

  /** Releases a closed document's index. */
  closeDocument(path: string): void {
    this.documentIndexes.delete(path);
  }

  /** Reuses an open document's index only for the same source, dialect, and configuration. */
  private documentIndex(
    text: string,
    path: string | undefined,
    dialect: CssDialect,
    configuration: CssDocConfiguration | undefined,
    parse: CssParse,
  ): { index: CssDocIndex; valueSites: CssValueSites } {
    const cached = path === undefined ? undefined : this.documentIndexes.get(path);
    if (
      cached?.text === text &&
      cached.dialect === dialect &&
      cached.configuration === configuration
    ) {
      return cached;
    }
    let root: ReturnType<CssParse> | undefined;
    const parseOnce: CssParse = (input) =>
      input === text ? (root ??= parse(input)) : parse(input);
    const index = createIndex(text, { configuration, parse: parseOnce });
    const valueSites = cssValueSites(text, { parse: parseOnce });
    if (path !== undefined && this.documentIndexes.has(path)) {
      this.documentIndexes.set(path, { text, dialect, configuration, index, valueSites });
    }
    return { index, valueSites };
  }

  /** Set the component-hover detail level (`compact` | `full` | `custom`), section map, and order. */
  setHoverDetail(
    detail: HoverDetail,
    sections: HoverSections = {},
    sectionOrder?: HoverSectionOrder,
  ): void {
    this.hoverDetail = detail;
    this.hoverSections = sections;
    this.hoverSectionOrder = sectionOrder;
  }

  /** Select the presentation used for hovers. */
  setHoverPresentation(presentation: HoverPresentation): void {
    this.hoverPresentation = presentation;
  }

  /** Replace the component index (single-scope path; e.g. after the CSS files change). */
  setIndex(index: CssDocIndex): void {
    this.scopes = [{ ...this.scopes[0], index }];
  }

  /** Set the per-rule severities (single-scope path). */
  setRuleSeverities(severities: RuleSeverities): void {
    this.scopes[0] = { ...this.scopes[0], severities };
  }

  /** Set the name-case conventions (single-scope path). */
  setNaming(naming: NamingRules): void {
    this.scopes[0] = { ...this.scopes[0], naming: resolveNaming(naming) };
  }

  /** Replace all config scopes (multi-config path; one per governing `cssdoc.json`). */
  setScopes(scopes: ConfigScope[]): void {
    if (scopes.length > 0) this.scopes = scopes;
  }

  private workspaceScopes(path?: string): ConfigScope[] {
    if (!path) return this.scopes;
    const roots = this.scopes
      .map((scope) => scope.workspaceRoot)
      .filter(
        (root): root is string => root !== undefined && root !== "" && containsPath(root, path),
      )
      .toSorted((a, b) => b.length - a.length);
    const scopes =
      roots.length > 0
        ? this.scopes.filter((scope) => !scope.workspaceRoot || scope.workspaceRoot === roots[0])
        : this.scopes.filter((scope) => !scope.workspaceRoot);
    const governing = scopes
      .filter((scope) => scope.dir !== "" && containsPath(scope.dir, path))
      .toSorted((a, b) => b.dir.length - a.dir.length)
      .at(0);
    if (governing !== undefined) return [governing];
    const shared = scopes.filter((scope) => !scope.dir);
    return shared.length > 0 ? shared : [this.outsideWorkspace];
  }

  /** The scope governing `path` — the deepest `cssdoc.json` dir containing it, else the default. */
  private scopeForPath(path?: string): ConfigScope {
    let best: ConfigScope | undefined;
    const scopes = this.workspaceScopes(path);
    if (path) {
      for (const s of scopes) {
        if (s.dir && containsPath(s.dir, path) && (!best || s.dir.length > best.dir.length)) {
          best = s;
        }
      }
    }
    return best ?? scopes.find((s) => !s.dir) ?? scopes[0];
  }

  /**
   * The scopes to resolve `text` against: the workspace scopes, plus — for a host document — an in-file
   * scope built from its own embedded CSS. So a component defined in a document's `<style>` block (or a
   * Vue SFC) is available to that same document's markup for hover, completion, definition, and usage
   * checks, not just components from the workspace's `.css` files.
   */
  private scopesFor(text: string, path?: string, languageId?: string): ConfigScope[] {
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    const scopes = this.workspaceScopes(path);
    if (!host) return scopes;
    const govern = this.scopeForPath(path);
    const parse = resolveParser(projectionDialect(text, { host }));
    return [
      ...scopes,
      {
        ...govern,
        index: safeCreateIndex(projectCss(text, { host }), {
          file: path, // so go-to-definition on a single-file component lands in this file
          configuration: govern.configuration,
          parse,
        }),
      },
    ];
  }

  /** The scope whose index defines one of `tokens` as a component (which owns the referenced class). */
  private scopeForBase(
    tokens: string[],
    scopes: ConfigScope[] = this.scopes,
  ): ConfigScope | undefined {
    return scopes.find((s) => tokens.some((t) => s.index.componentForClass(t)));
  }

  /**
   * Completions at a position: cssdoc `@tags` inside a doc comment (while authoring a stylesheet),
   * `var(--…)` custom properties, or classes/modifiers in a `class`/`className` attribute.
   */
  completions(
    text: string,
    position: LspPosition,
    path?: string,
    languageId?: string,
  ): LspCompletion[] {
    const offset = offsetAt(text, position);
    const before = text.slice(0, offset);
    const directiveTags = this.directiveTagCompletions(text, offset, path, languageId);
    if (directiveTags !== undefined) return directiveTags;
    const tags = this.docTagCompletions(text, offset, path, languageId);
    if (tags !== undefined) return tags;

    const scopes = this.scopesFor(text, path);
    if (COMPLETION_VAR.exec(before) !== null) {
      return this.customPropertyCompletions(scopes, path);
    }
    // Class completion — in a `class`/`className` attribute, or a usage helper (`clsx(…)`, Vue
    // `:class`, Svelte `class:name`). Offer the component's modifiers when a base is already present,
    // else the components.
    const tokens = classAttrAt(text, offset)?.tokens ?? this.usageSiteAt(text, offset);
    if (tokens) {
      const governing = this.scopeForPath(path);
      const scope =
        this.scopeForBase(tokens, scopes) ??
        (tokens.some((token) => governing.siblingIndex?.componentForClass(token))
          ? governing
          : undefined) ??
        governing;
      const index = scope.siblingIndex ?? scope.index;
      const base = tokens.find((token) => index.componentForClass(token));
      const references = this.completionReferences(scope, scopes);
      return completeClasses(base, index, references).map((completion) => toCompletion(completion));
    }
    return [];
  }

  private customPropertyCompletions(scopes: ConfigScope[], path?: string): LspCompletion[] {
    const seen = new Set<string>();
    const governing = this.scopeForPath(path);
    const indexes = [
      ...scopes.map((scope) => ({ scope, index: scope.index })),
      ...(governing.siblingIndex ? [{ scope: governing, index: governing.siblingIndex }] : []),
    ];
    return indexes
      .flatMap(({ scope, index }) =>
        completeCustomProperties(index, this.completionReferences(scope, scopes)),
      )
      .filter((completion) => {
        if (seen.has(completion.label)) return false;
        seen.add(completion.label);
        return true;
      })
      .map((completion) => toCompletion(completion));
  }

  private completionReferences(scope: ConfigScope, scopes: ConfigScope[]): HoverReferenceContext {
    const projectEntries = new Set(scopes.flatMap((item) => item.index.entries));
    const references = this.authorHoverReferences(scope);
    return {
      ...references,
      viewForEntry: (entry) => (projectEntries.has(entry) ? "author" : "public"),
      lookupFor: (context) => {
        if (!projectEntries.has(context.entry)) {
          return { workspace: { complete: false, sources: [] } };
        }
        return (
          references.lookupFor?.(context) ?? {
            workspace: { complete: true, sources: [{ index: scope.index }] },
          }
        );
      },
    };
  }

  /** Complete canonical tag names inside an authoring directive. */
  private directiveTagCompletions(
    text: string,
    offset: number,
    path?: string,
    languageId?: string,
  ): LspCompletion[] | undefined {
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    if (!host && (!languageId || !CSS_LANGUAGES.has(languageId))) return undefined;
    const projected = host ? projectCss(text, { host }) : text;
    const configuration = this.scopeForPath(path).configuration ?? new CssDocConfiguration();
    const context = completeDirectiveTags(projected, offset, configuration);
    if (!context) return undefined;
    const range = rangeOf(text, context.start, context.end);
    return context.tags.map((tag) => ({
      label: tag,
      kind: 14,
      detail: "directive tag",
      textEdit: { range, newText: tag },
    }));
  }

  private docTagCompletions(
    text: string,
    offset: number,
    path?: string,
    languageId?: string,
  ): LspCompletion[] | undefined {
    const before = text.slice(0, offset);
    const open = before.lastIndexOf(DOC_COMMENT_START_TEXT);
    if (open === -1 || open <= before.lastIndexOf(COMMENT_END_TEXT)) {
      return undefined;
    }
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    const authoring =
      (languageId && CSS_LANGUAGES.has(languageId)) ||
      (host !== undefined &&
        extractCssBlocks(text, { host }).some(
          (block) =>
            offset >= block.start.offset && offset <= block.start.offset + block.css.length,
        ));
    if (!authoring) return undefined;
    const config = this.scopeForPath(path).configuration ?? new CssDocConfiguration();
    const stages = this.stageValueCompletions(text, before, open, offset, config);
    if (stages !== undefined) return stages;
    return this.blockTagCompletions(text, before, offset, config);
  }

  /** Complete a partially typed block tag. */
  private blockTagCompletions(
    text: string,
    before: string,
    offset: number,
    configuration: CssDocConfiguration,
  ): LspCompletion[] | undefined {
    if (!COMPLETION_TAG.test(before)) return undefined;
    const seen = new Set<string>();
    const tagStart = before.lastIndexOf("@");
    const tagEnd = offset + (COMPLETION_TAG_SUFFIX.exec(text.slice(offset))?.[0].length ?? 0);
    const range = rangeOf(text, tagStart, tagEnd);
    return configuration.supportedTagDefinitions
      .filter((tag) => {
        if (seen.has(tag.tagName)) return false;
        seen.add(tag.tagName);
        return true;
      })
      .map((tag) => ({
        label: tag.tagName,
        kind: 14,
        detail: `${tag.syntaxKind} tag`,
        documentation: tag.description,
        textEdit: { range, newText: tag.tagName },
      }));
  }

  /** Complete an `@stage` value without offering block-tag completions. */
  private stageValueCompletions(
    text: string,
    before: string,
    commentStart: number,
    offset: number,
    configuration: CssDocConfiguration,
  ): LspCompletion[] | undefined {
    if (!RELEASE_STAGE_VALUE.test(before.slice(commentStart))) return undefined;
    const commentText = before.slice(commentStart);
    const valueStart =
      commentStart + Math.max(commentText.lastIndexOf(" "), commentText.lastIndexOf("\t")) + 1;
    const end = offset + (COMPLETION_TAG_SUFFIX.exec(text.slice(offset))?.[0].length ?? 0);
    return releaseStageCompletions(configuration).map((completion) => ({
      label: completion.label,
      kind: 14,
      detail: completion.detail,
      textEdit: { range: rangeOf(text, valueStart, end), newText: completion.label },
    }));
  }

  /** The class tokens of the usage site under `offset` — for completion in `clsx(…)` / `:class` /
   *  `class:name`, where the cursor sits in a string that isn't a `class="…"` attribute. */
  private usageSiteAt(text: string, offset: number): string[] | undefined {
    for (const site of scanClassUsages(text)) {
      if (site.tokens.length === 0) continue;
      const min = Math.min(...site.tokens.map((t) => t.start));
      const max = Math.max(...site.tokens.map((t) => t.end));
      if (offset >= min && offset <= max) return site.tokens.map((t) => t.token);
    }
    return undefined;
  }

  /**
   * Hover at a position. Resolves to a documentation card in three places: while authoring a stylesheet
   * (a selector/property in a `.css` file), while authoring embedded CSS (inside a `<style>` block, a
   * `css` template, or a Markdown CSS code fence — resolved against the projected CSS, which shares the
   * source's offsets), and over a class *usage* (`class`/`className`, `clsx(…)`, Vue `:class`, Svelte
   * `class:name`).
   */
  hover(
    text: string,
    position: LspPosition,
    path?: string,
    languageId?: string,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    const offset = offsetAt(text, position);
    const refHover = refHoverAt(
      text,
      offset,
      this.scopeForPath(path).configuration,
      this.hoverPresentation,
    );
    if (refHover) return refHover;

    // The governing scope supplies two indexes: `project` (the value graph for `var()` resolution and
    // this scope's own components) and `siblings` (that plus any declared providers' components, for
    // cross-component resolution).
    const governing = this.scopeForPath(path);
    const project = governing.index;
    const siblings = governing.siblingIndex ?? governing.index;

    // Authoring a stylesheet directly.
    if (languageId && CSS_LANGUAGES.has(languageId)) {
      return this.authoringHover(
        text,
        offset,
        path,
        resolveParser(dialectForFilename(path)),
        text,
        project,
        siblings,
        exampleFilter,
      );
    }
    // Authoring embedded CSS in a host document — run the same resolution over the projected CSS,
    // passing the original text so masked `${…}` interpolations are restored in the card.
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    if (host) {
      const parse = resolveParser(projectionDialect(text, { host }));
      const h = this.authoringHover(
        projectCss(text, { host }),
        offset,
        path,
        parse,
        text,
        project,
        siblings,
        exampleFilter,
      );
      if (h) return h;
    }

    return this.usageHover(text, offset, path, governing, exampleFilter);
  }

  private usageHover(
    text: string,
    offset: number,
    path: string | undefined,
    governing: ConfigScope,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    const scopes = this.scopesFor(text, path);
    const prop = propertyAt(text, offset);
    if (prop) {
      const propertyHover = this.customPropertyUsageHover(prop.name, scopes);
      if (propertyHover) return propertyHover;
    }
    const classScopes = governing.siblingIndex
      ? [...scopes, { ...governing, index: governing.siblingIndex }]
      : scopes;
    const token = this.usageTokenAt(text, offset, classScopes);
    return token ? this.classUsageHover(token, classScopes, governing, exampleFilter) : undefined;
  }

  private customPropertyUsageHover(
    propertyName: string,
    scopes: ConfigScope[],
  ): LspHover | undefined {
    for (const scope of scopes) {
      const hover = hoverForCustomProperty(
        propertyName,
        scope.index,
        scope.index,
        this.authorHoverReferences(scope),
      );
      if (hover) return { contents: hover.contents };
    }
    return undefined;
  }

  private classUsageHover(
    token: UsageToken,
    scopes: ConfigScope[],
    governing: ConfigScope,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    const base = token.base ?? token.token;
    const scope = this.scopeForBase([base], scopes) ?? governing;
    const providerOnly =
      scope.index === governing.siblingIndex && !governing.index.componentForClass(base);
    const hover = hoverForClass(
      base,
      token.token,
      scope.index,
      this.hoverDetail,
      this.hoverSections,
      this.hoverSectionOrder,
      exampleFilter,
      this.hoverPresentation,
      providerOnly ? undefined : this.authorHoverReferences(scope),
    );
    return hover ? { contents: hover.contents } : undefined;
  }

  private authorHoverReferences(scope: ConfigScope): HoverReferenceContext {
    return scope.hoverReferences?.() ?? { baseHref: "/", extension: ".md", view: "author" };
  }

  /**
   * An authoring hover over CSS `text`: the custom property or selector under `offset`, resolved against
   * a fresh index of that CSS (the file's own model, so unsaved edits are reflected). `project` is the
   * governing scope index — it supplies the value graph for `var()` resolution and the sibling
   * components a reference may point at (both live in other sheets the per-file index can't see).
   */
  private authoringHover(
    text: string,
    offset: number,
    path?: string,
    parse?: CssParse,
    source: string = text,
    project?: CssDocIndex,
    siblings?: CssDocIndex,
    exampleFilter?: ExampleFilter | null,
  ): LspHover | undefined {
    let index: CssDocIndex;
    try {
      const scope = this.scopeForPath(path);
      index = createIndex(text, {
        configuration: scope.configuration,
        modifierConvention:
          scope.configuration?.modifierConvention ?? scope.index.matcher.convention,
        parse: parse ?? resolveParser(dialectForFilename(path)),
      });
    } catch {
      return undefined;
    }
    // Restore any `${…}` the projection masked (a no-op for a real stylesheet, where source === text).
    const card = (contents: string): LspHover => ({
      contents: unmaskContent(contents, text, source),
    });
    const clsCard = (base: string, token: string, idx: CssDocIndex): LspHover | undefined => {
      const h = hoverForClass(
        base,
        token,
        idx,
        this.hoverDetail,
        this.hoverSections,
        this.hoverSectionOrder,
        exampleFilter,
        this.hoverPresentation,
        this.authorHoverReferences(this.scopeForPath(path)),
      );
      return h ? card(h.contents) : undefined;
    };

    // A custom property (`var(--…)` or a `--x:` declaration): the card resolves the value chain against
    // the project index, so `var(--a)` → `--a: var(--b)` → … reads through to a literal.
    const prop = propertyAt(text, offset);
    if (prop) {
      const h = hoverForCustomProperty(
        prop.name,
        index,
        project ?? index,
        this.authorHoverReferences(this.scopeForPath(path)),
      );
      if (h) return card(h.contents);
    }

    const family = this.attributeFamilyHover(text, offset, index, clsCard);
    if (family) return family;
    const cls = cssClassTokenAt(text, offset);
    if (!cls) return undefined;
    const resolved = resolveCssClass(cls, index);
    if (resolved) return clsCard(resolved.base, resolved.token, index);
    return this.externalClassHover(cls, index, siblings, project, exampleFilter, () =>
      this.authorHoverReferences(this.scopeForPath(path)),
    );
  }

  private attributeFamilyHover(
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

  private externalClassHover(
    cls: string,
    index: CssDocIndex,
    siblings?: CssDocIndex,
    project?: CssDocIndex,
    exampleFilter?: ExampleFilter | null,
    references?: () => HoverReferenceContext,
  ): LspHover | undefined {
    const external = siblings && resolveCssClass(cls, siblings);
    if (external) {
      const hover = this.classHover(
        external.base,
        external.token,
        siblings,
        exampleFilter,
        project?.componentForClass(external.base) ? references?.() : undefined,
      );
      if (hover) return hover;
    }
    const sibling = project && siblingComponentClass(cls, index, project);
    if (sibling) {
      const hover = this.classHover(sibling, sibling, project, exampleFilter, references?.());
      if (hover) return hover;
    }
    return undefined;
  }

  private classHover(
    base: string,
    token: string,
    index: CssDocIndex,
    exampleFilter?: ExampleFilter | null,
    references?: HoverReferenceContext,
  ): LspHover | undefined {
    const hover = hoverForClass(
      base,
      token,
      index,
      this.hoverDetail,
      this.hoverSections,
      this.hoverSectionOrder,
      exampleFilter,
      this.hoverPresentation,
      references,
    );
    return hover ? { contents: hover.contents } : undefined;
  }

  /**
   * The class-usage token under `offset` — covers `class`/`className`, `clsx(…)` and similar helpers,
   * Vue `:class`, and Svelte `class:name`, via the same scanner the usage diagnostics use.
   */
  private usageTokenAt(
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

  /**
   * Definition at a position — the CSS rule for the thing under the cursor. Mirrors {@link hover}: it
   * jumps from a class *usage* (`class`/`className`, `clsx(…)`, Vue `:class`, Svelte `class:name`) to the
   * rule, and from a selector/property authored in a stylesheet or embedded CSS to its own rule.
   */
  definition(
    text: string,
    position: LspPosition,
    path?: string,
    languageId?: string,
  ): LspLocation | undefined {
    const offset = offsetAt(text, position);

    if (languageId && CSS_LANGUAGES.has(languageId)) {
      return this.authoringDefinition(text, offset, path, resolveParser(dialectForFilename(path)));
    }
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    if (host) {
      const parse = resolveParser(projectionDialect(text, { host }));
      const d = this.authoringDefinition(projectCss(text, { host }), offset, path, parse);
      if (d) return d;
    }

    const scopes = this.scopesFor(text, path);
    const prop = propertyAt(text, offset);
    if (prop) return this.propertyDefinition(prop.name, scopes);
    const token = this.usageTokenAt(text, offset, scopes);
    if (token) return this.classDefinition(token, scopes, path);
    return undefined;
  }

  private classDefinition(
    token: { token: string; base?: string },
    scopes: ConfigScope[],
    path?: string,
  ): LspLocation | undefined {
    const scope = this.scopeForBase([token.base ?? token.token], scopes) ?? this.scopeForPath(path);
    for (const index of scope.definitionIndexes?.() ?? [scope.index]) {
      const location = definitionForClass(token.base ?? token.token, token.token, index);
      if (location) return this.toLocation(location);
    }
    return undefined;
  }

  private propertyDefinition(name: string, scopes: ConfigScope[]): LspLocation | undefined {
    for (const scope of scopes) {
      for (const index of scope.definitionIndexes?.() ?? [scope.index]) {
        const location = definitionForCustomProperty(name, index);
        if (location) return this.toLocation(location);
      }
    }
    return undefined;
  }

  /**
   * An authoring go-to-definition over CSS `text`: the rule for the property/selector under `offset`, in
   * the file's own model. `file: path` is set so the jump lands in this file (embedded offsets align).
   */
  private authoringDefinition(
    text: string,
    offset: number,
    path?: string,
    parse?: CssParse,
  ): LspLocation | undefined {
    let index: CssDocIndex;
    try {
      index = createIndex(text, {
        file: path,
        configuration: this.scopeForPath(path).configuration,
        parse: parse ?? resolveParser(dialectForFilename(path)),
      });
    } catch {
      return undefined;
    }
    const prop = propertyAt(text, offset);
    if (prop) {
      const loc = definitionForCustomProperty(prop.name, index);
      if (loc) return this.toLocation(loc);
    }
    const cls = cssClassTokenAt(text, offset);
    const resolved = cls ? resolveCssClass(cls, index) : undefined;
    if (resolved) return this.toLocation(definitionForClass(resolved.base, resolved.token, index));
    return undefined;
  }

  /**
   * Diagnostics for a document. For CSS the stylesheet is linted in place (doc-comment hygiene plus the
   * registered-property value checks); for other languages, class-attribute usage is checked against
   * the configured index.
   */
  diagnostics(text: string, languageId?: string, path?: string): LspDiagnostic[] {
    if (languageId && CSS_LANGUAGES.has(languageId)) {
      // Direct stylesheet: pick the parser from the extension (`.scss`/`.less` → dialect parser).
      return this.cssDiagnostics(text, path, dialectForFilename(path));
    }
    const out: LspDiagnostic[] = [];
    // Host documents (`.vue`/`.ts`/`.md` …) carry embedded CSS: lint the doc comments in place by
    // projecting to CSS first. The projection shares the source's offsets, so ranges land correctly.
    const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
    if (host) {
      const dialect = projectionDialect(text, { host });
      // Pass the original text as `source` so masked interpolations are restored in messages.
      out.push(...this.cssDiagnostics(projectCss(text, { host }), path, dialect, text));
    }
    // Consumer usage: check against every scope's index — the workspace scopes plus the document's own
    // embedded components (see `scopesFor`) — deduping identical diagnostics from any overlap. Use
    // `siblingIndex` (providers merged in) so a `@global` modifier documented on a provider's record
    // (e.g. a spacing utility) resolves against a component from this scope's own files.
    const seen = new Set<string>();
    for (const scope of this.scopesFor(text, path, languageId)) {
      out.push(...this.usageDiagnostics(text, scope, seen, path));
    }
    return out;
  }

  private usageDiagnostics(
    text: string,
    scope: ConfigScope,
    seen: Set<string>,
    path?: string,
  ): LspDiagnostic[] {
    const out: LspDiagnostic[] = [];
    const index = scope.siblingIndex ?? scope.index;
    const severities = severitiesForPath(scope, path);
    for (const candidate of this.modifierUsages(text, scope)) {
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
  private modifierUsages(text: string, scope: ConfigScope): UsageCandidate[] {
    // Providers' components count as documented bases too, so a component only reachable via a
    // `providers` entry (not this scope's own auto-detected files) is still recognized.
    const usageIndex = scope.siblingIndex ?? scope.index;
    const { matcher } = usageIndex;
    if (matcher.convention.structure === "attribute") {
      return this.attributeUsages(text, usageIndex);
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

  private attributeUsages(text: string, index: CssDocIndex): UsageCandidate[] {
    return [...text.matchAll(ATTRIBUTE_USAGE_TAG)].flatMap((tag) =>
      attributeUsagesForTag(text, tag, index),
    );
  }

  /**
   * Lint an open stylesheet against its governing scope: doc hygiene + registered-property checks.
   * `source` is the original document text; it differs from `text` only for embedded hosts, where `text`
   * is the CSS projection (interpolations masked). The projection is character-for-character with the
   * source, so a diagnostic's `maskedName` — the masked class token — can be restored for display by
   * slicing `source` at the token's offset (found in `text`).
   */
  private cssDiagnostics(
    text: string,
    path: string | undefined,
    dialect: CssDialect,
    source: string = text,
  ): LspDiagnostic[] {
    try {
      const scope = this.scopeForPath(path);
      const severities = severitiesForPath(scope, path);
      const policy = lintPolicyForPath(scope, path);
      const parse = resolveParser(dialect);
      const { index, valueSites } = this.documentIndex(
        text,
        path,
        dialect,
        scope.configuration,
        parse,
      );
      const context = scope.lintContext?.(path, source, index);
      const diags = lintIndexedCssDocs(text, {
        index,
        configuration: scope.configuration,
        siblingIndex: context?.siblingIndex ?? scope.siblingIndex ?? scope.index,
        referenceLookup: context?.referenceLookup,
        severities,
        naming: policy.naming,
        structureIgnore: policy.structureIgnore,
        ruleOptions: policy.ruleOptions,
        ruleSeveritiesByTag: tagSeveritiesForPath(scope, path),
        providerScopeComplete: context?.complete ?? scope.providerScopeComplete,
        valueSites,
      });
      return diags.map((diagnostic) => authoringDiagnostic(diagnostic, text, source));
    } catch (error) {
      return [cssParserDiagnostic(error)];
    }
  }

  /** Quick fixes for the given diagnostics (replace a deprecated modifier with its canonical). */
  codeActions(diagnostics: LspDiagnostic[], path?: string): LspCodeAction[] {
    const { matcher } = this.scopeForPath(path).index;
    const actions: LspCodeAction[] = [];
    for (const d of diagnostics) {
      if (d.data?.replace) {
        actions.push({
          title: `Replace with ${matcher.selectorFor(d.data.replace)}`,
          edit: { range: d.range, newText: d.data.replace },
        });
      }
    }
    return actions;
  }

  private toLocation(
    location:
      | {
          file?: string;
          span: { start: { line: number; column: number }; end: { line: number; column: number } };
        }
      | undefined,
  ): LspLocation | undefined {
    if (!location) return undefined;
    return {
      uri: location.file,
      range: {
        start: { line: location.span.start.line - 1, character: location.span.start.column - 1 },
        end: { line: location.span.end.line - 1, character: location.span.end.column - 1 },
      },
    };
  }

  /**
   * Semantic tokens for syntax highlighting in doc comments (`@component`, `@modifier`, `@deprecated`, etc).
   * Returns encoded tokens in LSP format: each token is [line, startChar, length, tokenType, modifiers].
   */
  semanticTokens(text: string, path?: string): LspSemanticToken[] {
    const host = path ? detectEmbeddedHost(path) : undefined;
    const projected = host ? projectCss(text, { host }) : text;
    const { configuration } = this.scopeForPath(path);
    return [
      ...semanticDirectiveTokens(text, projected),
      ...semanticDocCommentTokens(text, projected, configuration),
    ];
  }

  /**
   * Inlay hints for custom property metadata inline in CSS rules.
   * Shows property syntax, default values, and other metadata.
   */
  inlayHints(text: string, path?: string): LspInlayHint[] {
    const hints: LspInlayHint[] = [];
    const index = this.indexForInlayHints(text, path);

    // Show custom property metadata when used
    for (const prop of index.allCustomProperties()) {
      const propName = prop.property.name;
      // Use escaped pattern to find all property usages
      const pattern: RegExp = new RegExp(RegExp.escape(propName), "gu");
      const propMatches = text.matchAll(pattern);

      for (const match of propMatches) {
        const propStart = match.index ?? 0;
        const propPos = positionAt(text, propStart);
        const hintLabel = prop.property.syntax || "custom property";

        hints.push({
          position: propPos,
          label: hintLabel,
          kind: 1, // type hint
          tooltip: propertyHintTooltip(prop.property, prop.record),
        });
      }
    }

    return hints;
  }

  private indexForInlayHints(text: string, path?: string): CssDocIndex {
    const scope = this.scopeForPath(path);
    const host = path ? detectEmbeddedHost(path) : undefined;
    return scope.perFileOnly
      ? safeCreateIndex(host ? projectCss(text, { host }) : text, {
          file: path,
          configuration: scope.configuration,
          parse: resolveParser(host ? projectionDialect(text, { host }) : dialectForFilename(path)),
        })
      : scope.index;
  }
}

/** Copies provider completion data into the LSP completion shape. */
function toCompletion(c: {
  label: string;
  detail?: string;
  documentation?: string;
  deprecated?: boolean;
  sortText?: string;
}): LspCompletion {
  return {
    label: c.label,
    detail: c.detail,
    documentation: c.documentation,
    deprecated: c.deprecated,
    sortText: c.sortText,
  };
}
