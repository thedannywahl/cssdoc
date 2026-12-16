/**
 * `@cssdoc/embedded` — read cssdoc-annotated CSS out of host files where it lives embedded: JS/TS
 * tagged templates (such as `styled.x` and `css`, Lit, `keyframes`), HTML-like `<style>` blocks
 * (`.html`, `.vue`, `.svelte`, `.astro`), and Markdown/MDX code fences.
 *
 * The core is {@link projectCss}: it returns a character-for-character CSS **projection** of the host
 * source — identical length and newlines, with the embedded-CSS regions and any `/** … *\/` doc comment
 * kept in place, everything else blanked to spaces, and JS `${…}` interpolations masked. Because the
 * projection shares every offset/line/column with the source, all downstream CSS tooling
 * (`parseCssDocs`, `createIndex`, spans, ranges) works unchanged and correctly-positioned. Escaped
 * backticks inside JavaScript CSS templates are decoded with padding so Markdown fences remain
 * contiguous without shifting source positions.
 *
 * @module \@cssdoc/embedded
 */
import {
  type CssDocEntry,
  type CssInterpolationRange,
  type ParseOptions,
  isPortableSourceKey,
  parseCssDocs,
} from "@cssdoc/core";
import {
  fenceContentOffset,
  scanCodeBoundaryLine,
  type CodeBoundaryState,
} from "@cssdoc/core/lite";
import { type CssDialect as ParserDialect, type CssParse, resolveParser } from "@cssdoc/dialects";
import { type LintOptions, type Violation, lintCssDocs } from "@cssdoc/lint-core";
import {
  type NamedRegExp,
  NON_WHITESPACE_RUN,
  ASTERISK_CHAR,
  BACKSLASH_CHAR,
  BACKTICK_CHAR,
  BRACE_OPEN_CHAR,
  CARRIAGE_RETURN_CHAR,
  DOLLAR_CHAR,
  FORWARD_SLASH_CHAR,
  JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY,
  JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT,
  LINE_FEED_CHAR,
  QUOTE_DOUBLE_CHAR,
  QUOTE_SINGLE_CHAR,
} from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { detectEmbeddedHost } from "./host-detection.ts";
import type { CssDialect, EmbeddedCssRegion, EmbeddedHost } from "./host-types.ts";
import { blankStatements, statementInterpolations } from "./interpolation-context.ts";
import {
  projectionRecordEnds,
  resolveInterpolationRanges,
  type CssProjection,
  type InterpolationResolver,
} from "./interpolation-ranges.ts";
import { validateJavaScriptCssScan, type JavaScriptCssScanner } from "./javascript-scanner.ts";
import {
  skipBlockComment,
  skipInterpolation,
  skipLineComment,
  skipString,
  skipTemplate,
} from "./js-lexemes.ts";
import {
  hasModelSourceOptions,
  validateInterpolationResolverInput,
  type ModelInput,
} from "./model-input-validation.ts";
import { createDialectProjectionParser } from "./projection-parser.ts";
import { writeProjectionRange } from "./projection-text.ts";
import { applyRecordMetadata, type RecordMetadataResolver } from "./record-metadata.ts";
import { nearestDocComment, recoverCssDocs, type EmbeddedRecoveryResult } from "./recovery.ts";

export { scanClassUsages, type ClassToken, type ClassUsageSite } from "./class-usage.ts";
export type {
  CssProjection,
  InterpolationRange,
  InterpolationResolver,
} from "./interpolation-ranges.ts";
export { projectionRecordEnds, resolveInterpolationRanges } from "./interpolation-ranges.ts";
export type { CssDialect, EmbeddedCssRegion, EmbeddedHost } from "./host-types.ts";
export { detectEmbeddedHost } from "./host-detection.ts";
export { assertRecordIdentities, type RecordMetadataResolver } from "./record-metadata.ts";
export type { EmbeddedRecoveryResult, EmbeddedSyntaxDiagnostic } from "./recovery.ts";
export type {
  JavaScriptCssScan,
  JavaScriptCssScanner,
  JavaScriptSourceRange,
} from "./javascript-scanner.ts";
export {
  hasModelSourceOptions,
  validateProjectModelInput,
  type ModelInput,
} from "./model-input-validation.ts";

/**
 * Resolve source input to the documentation model without applying output projection.
 *
 * @param input - Parsed entries or source strings with host and dialect options.
 * @returns The supplied entries or the parsed model.
 */
export function resolveModelInput(input: ModelInput): CssDocEntry[] {
  validateInterpolationResolverInput(input);
  if (input.entries) return input.entries;
  validateModelSource(input);
  const css = Array.isArray(input.css) ? input.css.join("\n") : (input.css ?? "");
  const parse = input.dialect && input.dialect !== "css" ? resolveParser(input.dialect) : undefined;
  return input.lang && input.lang !== "css"
    ? parseCssDocsFromSource(css, {
        host: input.lang,
        configuration: input.configuration,
        fileName: input.sourceKey,
        parse,
        resolveInterpolations: input.resolveInterpolations,
        scanJavaScript: input.scanJavaScript,
        applyTemplateMetadata: input.applyTemplateMetadata,
      })
    : parseCssDocs(css, { configuration: input.configuration, fileName: input.sourceKey, parse });
}

/** Validates the identity of a source input before parsing. */
function validateModelSource(input: ModelInput): void {
  if (input.sourceKey !== undefined && !isPortableSourceKey(input.sourceKey)) {
    throw new TypeError("sourceKey must be a portable source key.");
  }
  if (input.sourceKey !== undefined && Array.isArray(input.css)) {
    throw new TypeError("A sourceKey identifies one CSS source, not an array.");
  }
}

/**
 * Select a resolved project or parse source input, rejecting conflicting options.
 *
 * @param input - A project or model input.
 * @returns The project or the parsed model.
 * @throws If project and source input are supplied together.
 */
export function resolveProjectModelInput<T extends object>(
  input: Omit<ModelInput, "css"> & { css?: string; project?: T },
): T | CssDocEntry[] {
  if (
    input.project !== undefined &&
    input.project !== null &&
    (hasModelSourceOptions(input) || input.entries !== undefined)
  ) {
    throw new TypeError("Pass either a project or source entries and parser options, not both.");
  }
  if (input.project !== undefined && input.project !== null) return input.project;
  validateSingleModelInput(input);
  return resolveModelInput(input);
}

/** Validates the single-source input accepted by output adapters. */
function validateSingleModelInput(input: Omit<ModelInput, "css"> & { css?: string }): void {
  if (input.entries !== undefined && (input.css !== undefined || input.sourceKey !== undefined)) {
    throw new TypeError("Pass either entries or a CSS source, not both.");
  }
  if (input.entries === undefined && input.css === undefined) {
    throw new TypeError("A project, entries, or CSS source is required.");
  }
  if (input.css !== undefined) {
    if (typeof input.css !== "string") throw new TypeError("CSS must be a single source string.");
    if (!isPortableSourceKey(input.sourceKey)) {
      throw new TypeError("A portable sourceKey is required with CSS.");
    }
  }
}

/** Options for the extraction/projection. Extra `ParseOptions`/`LintOptions` fields pass through. */
export interface EmbeddedOptions {
  /** Which host scanner to run. `"auto"` (default) picks by {@link EmbeddedOptions.filename}, else runs all. */
  host?: EmbeddedHost | "auto";
  /** The source's filename, used by `host: "auto"` to choose a scanner. */
  filename?: string;
  /** JS tag identifiers that introduce a CSS template. Defaults to the common CSS-in-JS set. */
  tags?: readonly string[];
  /** Resolve scanner-detected interpolations without changing projected CSS or source offsets. */
  resolveInterpolations?: InterpolationResolver;
  /** Optional parser-backed scanner for a complete JavaScript host source. */
  scanJavaScript?: JavaScriptCssScanner;
  /** Attach host binding metadata without changing parsed record identities. */
  applyTemplateMetadata?: RecordMetadataResolver;
}

/** One embedded CSS region discovered in a host source. */
export interface CssBlock {
  /** The region's CSS text (interpolations masked). */
  css: string;
  /** The host the region came from. */
  host: EmbeddedHost;
  /** The region's stylesheet dialect (from a `lang` attribute, fence info-string, or `"css"`). */
  dialect: CssDialect;
  /** Region start: 1-based line, 0-based column, and 0-based UTF-16 offset in the host source. */
  start: {
    /** 1-based line number. */
    line: number;
    /** 0-based column number. */
    column: number;
    /** 0-based UTF-16 offset in the host source. */
    offset: number;
  };
}

/** The default JS tags treated as CSS templates. */
export const DEFAULT_TAGS: readonly string[] = [
  "css",
  "styled",
  "createGlobalStyle",
  "keyframes",
  "injectGlobal",
];
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures the stylesheet language from a style-block attribute. */
const LANG_ATTRIBUTE = /\blang\s*=\s*["']?(?<language>[a-z]+)/iu as NamedRegExp<
  LocalCaptureNames["index.LANG_ATTRIBUTE"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Stores the source range, host type, and dialect of an embedded CSS region. */
type Region = EmbeddedCssRegion;
/** Stores a source range whose contents are masked during scanning or projection. */
interface Mask {
  start: number;
  end: number;
  incomplete?: boolean;
}

/** Maps a language attribute to a supported stylesheet dialect. */
const dialectFromLang = (lang: string | undefined): CssDialect => {
  const l = lang?.toLowerCase();
  return l === "scss" || l === "sass" || l === "less" ? l : "css";
};

/** Skips a JavaScript regular-expression literal, returning undefined for division or an unclosed literal. */
function skipRegexLiteral(src: string, start: number): number | undefined {
  let inCharacterClass = false;
  for (let i = start + 1; i < src.length; i++) {
    const character = src[i];
    if (character === LINE_FEED_CHAR || character === CARRIAGE_RETURN_CHAR) return undefined;
    switch (character) {
      case BACKSLASH_CHAR:
        i++;
        break;
      case "[":
        inCharacterClass = true;
        break;
      case "]":
        inCharacterClass = false;
        break;
      case FORWARD_SLASH_CHAR:
        if (!inCharacterClass) return regexLiteralEnd(src, i);
        break;
      default:
        break;
    }
  }
  return undefined;
}

/** Returns the end of a regular-expression literal after its closing slash and flags. */
function regexLiteralEnd(src: string, slash: number): number {
  let end = slash + 1;
  while (isIdentifierPart(src.codePointAt(end))) end += codePointWidth(src.codePointAt(end));
  return end;
}

/** Whether a character can continue a JavaScript identifier. */
function isIdentifierPart(code: number | undefined): boolean {
  return (
    code !== undefined &&
    (code >= 128 || code === 36 || code === 95 || isAsciiLetter(code) || isAsciiDigit(code))
  );
}

/** Whether a code point is an ASCII letter. */
function isAsciiLetter(code: number): boolean {
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

/** Whether a code point is an ASCII digit. */
function isAsciiDigit(code: number): boolean {
  return code >= 48 && code <= 57;
}

/** Returns the UTF-16 width of a code point. */
function codePointWidth(code: number | undefined): number {
  return code !== undefined && code > 0xff_ff ? 2 : 1;
}

/** Whether a preceding keyword can be followed by a regular-expression expression. */
function regexMayFollowKeyword(word: string): boolean {
  return [
    "await",
    "case",
    "delete",
    "do",
    "else",
    "in",
    "instanceof",
    "new",
    "of",
    "return",
    "throw",
    "typeof",
    "void",
    "yield",
  ].includes(word);
}

/** Skips a block comment and records doc-comment ranges. */
function scanBlockComment(src: string, start: number, comments: Mask[]): number {
  const end = skipBlockComment(src, start);
  if (src[start + 2] === ASTERISK_CHAR) {
    comments.push({ start, end: Math.min(end + 1, src.length), incomplete: end >= src.length });
  }
  return end;
}

/** Scans a tagged CSS template and records interpolation masks. */
function scanCssTemplate(src: string, start: number, masks: Mask[]): Region {
  let end = start;
  for (; end < src.length; end++) {
    if (src[end] === BACKSLASH_CHAR) end++;
    else if (src[end] === BACKTICK_CHAR) break;
    else if (src[end] === DOLLAR_CHAR && src[end + 1] === BRACE_OPEN_CHAR) {
      const next = Math.min(skipInterpolation(src, end), src.length);
      masks.push({ start: end, end: next });
      end = next - 1;
    }
  }
  return { start, end, host: "js", dialect: "css" };
}

/** Skips JavaScript comments and quoted strings during template scanning. */
function skipJsLexeme(src: string, index: number, comments: Mask[]): number | undefined {
  const character = src[index];
  if (character === FORWARD_SLASH_CHAR && src[index + 1] === FORWARD_SLASH_CHAR) {
    return skipLineComment(src, index);
  }
  if (character === FORWARD_SLASH_CHAR && src[index + 1] === ASTERISK_CHAR) {
    return scanBlockComment(src, index, comments);
  }
  if (character === QUOTE_SINGLE_CHAR || character === QUOTE_DOUBLE_CHAR) {
    return skipString(src, index, character);
  }
  return undefined;
}

/** Scans a tagged template as CSS or skips an ordinary template. */
function scanTaggedTemplate(
  src: string,
  index: number,
  tagRe: RegExp,
  regions: Region[],
  masks: Mask[],
): number {
  const isCss = tagRe.test(src.slice(Math.max(0, index - 256), index));
  if (!isCss) return skipTemplate(src, index);
  const region = scanCssTemplate(src, index + 1, masks);
  regions.push(region);
  return region.end;
}

/** Tracks the lexical context that determines whether a slash can begin a regexp. */
interface JsScanContext {
  tagRe: RegExp;
  regions: Region[];
  masks: Mask[];
  comments: Mask[];
  regexMayStart: boolean;
}

/** Punctuation after which an expression, and therefore a regexp, may begin. */
const REGEX_PREFIX_PUNCTUATION = new Set([
  "(",
  "[",
  "{",
  ",",
  ";",
  ":",
  "?",
  "=",
  "!",
  "~",
  "+",
  "-",
  "*",
  "%",
  "&",
  "|",
  "^",
  "<",
  ">",
]);

/** Skips a comment or regular expression, or treats the slash as a division operator. */
function scanJsSlash(src: string, index: number, context: JsScanContext): number {
  const commentEnd = skipJsLexeme(src, index, context.comments);
  if (commentEnd !== undefined) return commentEnd;
  const regexEnd = context.regexMayStart ? skipRegexLiteral(src, index) : undefined;
  if (regexEnd !== undefined) {
    context.regexMayStart = false;
    return regexEnd - 1;
  }
  context.regexMayStart = true;
  return index;
}

/** Updates whether the next slash may open a regexp after a word or punctuation token. */
function updateRegexContext(src: string, index: number, context: JsScanContext): number {
  const code = src.codePointAt(index);
  if (code !== undefined && isIdentifierStart(code)) {
    let end = index;
    while (isIdentifierPart(src.codePointAt(end))) {
      end += codePointWidth(src.codePointAt(end));
    }
    const isPropertyName = src[index - 1] === ".";
    context.regexMayStart = !isPropertyName && regexMayFollowKeyword(src.slice(index, end));
    return end - 1;
  }
  if (isJsWhitespace(src[index])) return index;
  context.regexMayStart = REGEX_PREFIX_PUNCTUATION.has(src[index]);
  return index;
}

/** Whether a Unicode code point can start a JavaScript identifier. */
function isIdentifierStart(code: number): boolean {
  return isIdentifierPart(code) && !(code >= 48 && code <= 57);
}

/** Whether a source character is JavaScript whitespace relevant to this scanner. */
function isJsWhitespace(character: string | undefined): boolean {
  return (
    character === " " ||
    character === "\t" ||
    character === LINE_FEED_CHAR ||
    character === CARRIAGE_RETURN_CHAR
  );
}

/** Processes one JS token and returns its final source index. */
function scanJsToken(src: string, index: number, context: JsScanContext): number {
  const character = src[index];
  if (character === FORWARD_SLASH_CHAR) return scanJsSlash(src, index, context);
  if (character === QUOTE_SINGLE_CHAR || character === QUOTE_DOUBLE_CHAR) {
    context.regexMayStart = false;
    return skipString(src, index, character);
  }
  if (character === BACKTICK_CHAR) {
    context.regexMayStart = false;
    return scanTaggedTemplate(src, index, context.tagRe, context.regions, context.masks);
  }
  return updateRegexContext(src, index, context);
}

/** Find embedded CSS regions in JS/TS: tagged-template literals whose tag is in {@link EmbeddedOptions.tags}. */
function scanJs(
  src: string,
  tags: readonly string[],
): { regions: Region[]; masks: Mask[]; comments: Mask[] } {
  const regions: Region[] = [];
  const masks: Mask[] = [];
  const comments: Mask[] = [];
  if (tags.length === 0) return { regions, masks, comments };
  // Matches a CSS tag expression immediately before a backtick: `css`, `styled.x`, `styled(x)`, chains.
  const tagRe = new RegExp(
    `${JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY.source}(?:${tags.map((tag) => RegExp.escape(tag)).join("|")})${JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT.source}*\\s*$`,
    "u",
  );
  const context: JsScanContext = { tagRe, regions, masks, comments, regexMayStart: true };
  for (let i = 0; i < src.length; i++) {
    i = scanJsToken(src, i, context);
  }
  return { regions, masks, comments };
}

/** Builds a style region from the opener's attributes. */
function htmlStyleRegion(attributes: string | undefined, start: number, end: number): Region {
  if (attributes === undefined) throw new Error("Style opener is missing its attributes capture");
  const lang = LANG_ATTRIBUTE.exec(attributes)?.groups.language;
  return { start, end, host: "html", dialect: dialectFromLang(lang) };
}

/** Finds the end of one raw-text HTML element. */
function htmlRawTextEnd(source: string, start: number, closing: RegExp): number {
  closing.lastIndex = start;
  return closing.exec(source)?.index ?? source.length;
}

/**
 * Find `<style …>…</style>` regions in HTML-like sources, ignoring HTML comments and script bodies.
 */
function scanHtml(src: string): { regions: Region[] } {
  const regions: Region[] = [];
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const open = /<!--|<(?<tag>style|script)(?=[\s/>])(?<attributes>[^>]*)>/giu as NamedRegExp<
    LocalCaptureNames["index.open"]
  >;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  const closeTag = /<\/style(?=[\s/>])/giu;
  const closeScript = /<\/script(?=[\s/>])/giu;
  let m = open.exec(src);
  while (m) {
    const tag = m.groups.tag?.toLowerCase();
    if (!tag) {
      const end = src.indexOf("-->", open.lastIndex);
      open.lastIndex = end === -1 ? src.length : end + 3;
      m = open.exec(src);
      continue;
    }
    const contentStart = m.index + m[0].length;
    const closing = tag === "script" ? closeScript : closeTag;
    const end = htmlRawTextEnd(src, contentStart, closing);
    if (tag === "style") {
      regions.push(htmlStyleRegion(m.groups.attributes, contentStart, end));
    }
    open.lastIndex = end;
    m = open.exec(src);
  }
  return { regions };
}

/** Mutable state for extracting Markdown fences. */
interface MarkdownScan {
  state: CodeBoundaryState;
  regions: Region[];
  blanks: Mask[];
  active?: Region;
}

/** Advances one Markdown line and records fence content and container prefixes. */
function scanMarkdownLine(context: MarkdownScan, line: string, start: number, next: number): void {
  const { state, regions, blanks } = context;
  const previous = state.fence;
  const contentOffset = fenceContentOffset(line, state);
  scanCodeBoundaryLine(line, state);
  if (context.active && previous !== state.fence) {
    context.active.end = start;
    regions.push(context.active);
    context.active = undefined;
  } else if (context.active && contentOffset !== undefined) {
    blanks.push({ start, end: start + contentOffset });
  }
  if (state.fence && previous !== state.fence) {
    const language = NON_WHITESPACE_RUN.exec(state.fence.info)?.[0].toLowerCase();
    if (language && ["css", "scss", "sass", "less"].includes(language)) {
      context.active = {
        start: next,
        end: next,
        host: "markdown",
        dialect: dialectFromLang(language),
      };
    }
  }
}

/** Find fenced CSS and SCSS code blocks in Markdown/MDX. */
function scanMarkdown(src: string): { regions: Region[]; blanks: Mask[] } {
  const context: MarkdownScan = {
    state: { containers: [], indented: false, paragraph: false },
    regions: [],
    blanks: [],
  };
  for (let start = 0; start < src.length;) {
    const newline = src.indexOf(LINE_FEED_CHAR, start);
    const end = newline === -1 ? src.length : newline;
    const next = newline === -1 ? src.length : newline + 1;
    scanMarkdownLine(context, src.slice(start, end), start, next);
    start = next;
  }
  if (context.active) {
    context.active.end = src.length;
    context.regions.push(context.active);
  }
  return { regions: context.regions, blanks: context.blanks };
}

/** Runs the selected host scanner or unions all scanners in auto mode. */
function scan(
  source: string,
  opts: EmbeddedOptions,
): { regions: Region[]; masks: Mask[]; comments: Mask[]; blanks: Mask[] } {
  const host = opts.host && opts.host !== "auto" ? opts.host : detectEmbeddedHost(opts.filename);
  const tags = opts.tags ?? DEFAULT_TAGS;
  if (opts.scanJavaScript) {
    if (host && host !== "js") throw new TypeError("JavaScript scanners require a JS host.");
    const result = opts.scanJavaScript(source, tags);
    validateJavaScriptCssScan(source, result);
    return { ...result, blanks: [] };
  }
  if (host === "js") return { ...scanJs(source, tags), blanks: [] };
  if (host === "html") {
    return { regions: scanHtml(source).regions, masks: [], comments: [], blanks: [] };
  }
  if (host === "markdown") {
    return { ...scanMarkdown(source), masks: [], comments: [] };
  }
  // "auto" with no filename hint: run all finders and union the regions.
  const js = scanJs(source, tags);
  const markdown = scanMarkdown(source);
  return {
    regions: [...js.regions, ...scanHtml(source).regions, ...markdown.regions],
    masks: js.masks,
    comments: js.comments,
    blanks: markdown.blanks,
  };
}

/**
 * Project a host source down to a CSS string: same length and line structure, with embedded-CSS
 * regions and outer `/** … *\/` doc comments kept in place, everything else blanked, and JS `${…}`
 * interpolations masked. The result feeds any CSS tool with source-accurate positions.
 *
 * @param source - The complete host-language source.
 * @param opts - Host detection and CSS template tag options.
 * @returns The projected CSS and interpolation ranges in host-source offsets.
 */
export function projectCssWithInterpolations(
  source: string,
  opts: EmbeddedOptions = {},
): CssProjection {
  const { regions, masks, comments, blanks } = scan(source, opts);
  const statements = statementInterpolations(
    source,
    regions.filter((region) => region.host === "js"),
    masks,
  );
  // Only keep the last doc comment before each CSS region — the one that documents that template.
  // Keeping all comments lets TSDoc prose containing `@component`-like examples trigger false records.
  const commentSet = new Set<Mask>();
  for (const region of regions) {
    const best = nearestDocComment(comments, region.start);
    if (best) commentSet.add(best);
  }
  const out: string[] = Array.from({ length: source.length }, (_, i) =>
    source[i] === LINE_FEED_CHAR || source[i] === CARRIAGE_RETURN_CHAR ? source[i] : " ",
  );
  for (const range of regions) {
    writeProjectionRange(out, source, range, false, range.host === "js");
  }
  for (const comment of commentSet) writeProjectionRange(out, source, comment, false);
  for (const range of masks) writeProjectionRange(out, source, range, true);
  blankStatements(out, source, statements);
  for (const range of blanks) out.fill(" ", range.start, range.end);
  return {
    css: out.join(""),
    regions: regions.map((region) => ({ ...region })),
    interpolations: masks.map((mask) => ({
      start: mask.start,
      end: mask.end,
      kind: statements.has(mask) ? "statement" : "dynamic",
    })),
  };
}

/** Project embedded CSS while preserving the host source's offsets and line endings. */
export function projectCss(source: string, opts: EmbeddedOptions = {}): string {
  return projectCssWithInterpolations(source, opts).css;
}

/**
 * Extract each embedded CSS region as a discrete block, with its source position and dialect.
 *
 * @param source - The complete host-language source.
 * @param opts - Host detection and CSS template tag options.
 * @returns Blocks in scanner order, with interpolations masked in their CSS.
 */
export function extractCssBlocks(source: string, opts: EmbeddedOptions = {}): CssBlock[] {
  const projected = projectCss(source, opts);
  return scan(source, opts).regions.map((r) => {
    let line = 1;
    let column = 0;
    for (let i = 0; i < r.start; i++) {
      if (source[i] === CARRIAGE_RETURN_CHAR) {
        if (source[i + 1] === LINE_FEED_CHAR && i + 1 < r.start) i++;
        line++;
        column = 0;
      } else if (source[i] === LINE_FEED_CHAR) {
        line++;
        column = 0;
      } else {
        column++;
      }
    }
    return {
      css: projected.slice(r.start, r.end),
      host: r.host,
      dialect: r.dialect,
      start: { line, column, offset: r.start },
    };
  });
}

/**
 * Choose one parser dialect for the projection: `scss` (including `sass`) wins over `less`, which wins
 * over `css`. A source with no embedded regions uses `css`.
 *
 * @param source - The complete host-language source.
 * @param opts - Host detection and CSS template tag options.
 * @returns The dialect selected for the combined projection.
 */
export const projectionDialect = (source: string, opts: EmbeddedOptions = {}): ParserDialect => {
  let dialect: ParserDialect = "css";
  for (const region of scan(source, opts).regions) {
    if (region.dialect === "scss" || region.dialect === "sass") return "scss";
    if (region.dialect === "less") dialect = "less";
  }
  return dialect;
};

/** Identifies region boundaries and dialects for cached projection parsers. */
export function projectionParserKey(source: string, opts: EmbeddedOptions = {}): string {
  return JSON.stringify(
    scan(source, opts).regions.map(({ start, end, dialect }) => [start, end, dialect]),
  );
}

/** Selects a projection parser that preserves each embedded region's dialect. */
export function projectionParser(source: string, opts: EmbeddedOptions = {}): CssParse {
  const projection = projectCss(source, opts);
  const { regions } = scan(source, opts);
  return createDialectProjectionParser(projection, regions, projectionDialect(source, opts));
}

/** Prepares a projection and its parser for embedded parsing or linting. */
function prepareEmbeddedSource<
  T extends EmbeddedOptions & {
    parse?: CssParse;
    interpolations?: readonly CssInterpolationRange[];
    recordEndOffsets?: readonly number[];
  },
>(source: string, opts: T) {
  const parse = opts.parse ?? projectionParser(source, opts);
  const projection = projectCssWithInterpolations(source, opts);
  const ranges = resolveInterpolationRanges(source, projection, opts);
  return {
    css: projection.css,
    projection,
    options: {
      ...opts,
      parse,
      interpolations: ranges,
      recordEndOffsets: opts.recordEndOffsets ?? projectionRecordEnds(projection),
    },
  };
}

/**
 * Project a host source and parse its cssdoc records. Unless `opts.parse` is provided, the parser is
 * selected independently for each detected dialect.
 *
 * @param source - The complete host-language source.
 * @param opts - Projection and core parser options.
 * @returns The parsed records.
 * @throws If projection or parsing fails.
 */
export function parseCssDocsFromSource(
  source: string,
  opts: EmbeddedOptions & ParseOptions = {},
): CssDocEntry[] {
  const { css, options, projection } = prepareEmbeddedSource(source, opts);
  const entries = parseCssDocs(css, options);
  return applyRecordMetadata(source, projection, entries, opts);
}

/** Parse embedded CSS while reporting and recovering unfinished block comments. */
export function recoverCssDocsFromSource(
  source: string,
  opts: EmbeddedOptions & ParseOptions = {},
): EmbeddedRecoveryResult {
  const { regions, comments } = scan(source, opts);
  const projection = projectCssWithInterpolations(source, opts);
  const ranges = resolveInterpolationRanges(source, projection, opts);
  const result = recoverCssDocs(source, projection.css, regions, comments, {
    ...opts,
    interpolations: ranges,
    recordEndOffsets: opts.recordEndOffsets ?? projectionRecordEnds(projection),
  });
  return { ...result, entries: applyRecordMetadata(source, projection, result.entries, opts) };
}

/**
 * Project a host source and lint its cssdoc records. Unless `opts.parse` is provided, the parser is
 * selected independently for each detected dialect.
 *
 * @param source - The complete host-language source.
 * @param opts - Projection and lint options.
 * @returns Violations with source-relative line numbers.
 * @throws If projection or linting fails.
 */
export function lintCssDocsFromSource(
  source: string,
  opts: EmbeddedOptions & LintOptions = {},
): Violation[] {
  const { css, options } = prepareEmbeddedSource(source, opts);
  return lintCssDocs(css, options);
}
