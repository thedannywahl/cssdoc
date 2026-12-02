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
  type CssDocConfiguration,
  type CssDocEntry,
  type ParseOptions,
  isPortableSourceKey,
  parseCssDocs,
} from "@cssdoc/core";
import {
  fenceContentOffset,
  scanCodeBoundaryLine,
  type CodeBoundaryState,
} from "@cssdoc/core/lite";
import { type CssDialect as ParserDialect, resolveParser } from "@cssdoc/dialects";
import { type LintOptions, type Violation, lintCssDocs } from "@cssdoc/lint-core";
import {
  type NamedRegExp,
  JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE,
  NON_WHITESPACE_RUN,
  ASTERISK_CHAR,
  BACKSLASH_CHAR,
  BACKTICK_CHAR,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN_CHAR,
  CARRIAGE_RETURN_CHAR,
  DOLLAR_CHAR,
  FILE_EXTENSION,
  FORWARD_SLASH_CHAR,
  JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY,
  JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT,
  LINE_FEED_CHAR,
  QUOTE_DOUBLE_CHAR,
  QUOTE_SINGLE_CHAR,
} from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";

/** A host language cssdoc can pull embedded CSS out of. */
export type EmbeddedHost = "js" | "html" | "markdown";

/** A stylesheet dialect identified in an embedded region. `sass` is parsed as SCSS syntax. */
export type CssDialect = "css" | "scss" | "sass" | "less";

/** A parsed model or source input shared by the output adapters. */
export interface ModelInput {
  /** Source strings to concatenate with newlines and parse; defaults to an empty string. */
  css?: string | string[];
  /** Parsed entries; when supplied, they take precedence over source and parser options. */
  entries?: CssDocEntry[];
  /** Tag configuration used when parsing CSS. */
  configuration?: CssDocConfiguration;
  /** Portable source key recorded on parsed entries. */
  sourceKey?: string;
  /** Non-CSS hosts extract embedded CSS first. Defaults to CSS. */
  lang?: EmbeddedHost | "css";
  /** Stylesheet dialect used to select the parser. Defaults to CSS. */
  dialect?: ParserDialect;
}

/**
 * Resolve source input to the documentation model without applying output projection.
 *
 * @param input - Parsed entries or source strings with host and dialect options.
 * @returns The supplied entries or the parsed model.
 */
export function resolveModelInput(input: ModelInput): CssDocEntry[] {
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
  input: ModelInput & { project?: T },
): T | CssDocEntry[] {
  if (
    input.project !== undefined &&
    input.project !== null &&
    (input.css !== undefined ||
      input.sourceKey !== undefined ||
      input.entries !== undefined ||
      input.lang !== undefined ||
      input.dialect !== undefined)
  ) {
    throw new TypeError("Pass either a project or source entries and parser options, not both.");
  }
  return input.project ?? resolveModelInput(input);
}

/** Options for the extraction/projection. Extra `ParseOptions`/`LintOptions` fields pass through. */
export interface EmbeddedOptions {
  /** Which host scanner to run. `"auto"` (default) picks by {@link EmbeddedOptions.filename}, else runs all. */
  host?: EmbeddedHost | "auto";
  /** The source's filename, used by `host: "auto"` to choose a scanner. */
  filename?: string;
  /** JS tag identifiers that introduce a CSS template. Defaults to the common CSS-in-JS set. */
  tags?: readonly string[];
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
interface Region {
  start: number;
  end: number;
  host: EmbeddedHost;
  dialect: CssDialect;
}
/** Stores a source range whose contents are masked during scanning or projection. */
interface Mask {
  start: number;
  end: number;
}

/** Maps a language attribute to a supported stylesheet dialect. */
const dialectFromLang = (lang: string | undefined): CssDialect => {
  const l = lang?.toLowerCase();
  return l === "scss" || l === "sass" || l === "less" ? l : "css";
};

/**
 * Detect the embedded host for a filename, or `undefined` when it isn't one cssdoc extracts from
 * (including plain `.css`/`.scss`/`.less`, which callers should feed through as-is rather than project).
 */
export const detectEmbeddedHost = (filename?: string): EmbeddedHost | undefined => {
  const ext =
    filename === undefined
      ? undefined
      : FILE_EXTENSION.exec(filename.toLowerCase())?.groups.extension;
  if (!ext) return undefined;
  if (["js", "jsx", "ts", "tsx", "mjs", "cjs", "mts", "cts"].includes(ext)) return "js";
  if (["html", "htm", "vue", "svelte", "astro"].includes(ext)) return "html";
  if (["md", "mdx", "markdown"].includes(ext)) return "markdown";
  return undefined;
};

/** Skip a JS `${ … }` interpolation starting at `start` (the `$`). Returns the index just past the `}`. */
function skipInterpolation(src: string, start: number): number {
  let depth = 0;
  let i = start + 1; // past '$'
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === BRACE_OPEN_CHAR) depth++;
    else if (c === BRACE_CLOSE_CHAR) {
      depth--;
      if (depth === 0) return i + 1;
    } else if (c === QUOTE_SINGLE_CHAR || c === QUOTE_DOUBLE_CHAR) {
      i = skipString(src, i, c);
    } else if (c === BACKTICK_CHAR) {
      i = skipTemplate(src, i);
    }
  }
  return i;
}

/** Skip a quoted string starting at `start` (the quote). Returns the index of the closing quote. */
function skipString(src: string, start: number, quote: string): number {
  let i = start + 1;
  for (; i < src.length; i++) {
    if (src[i] === BACKSLASH_CHAR) i++;
    else if (src[i] === quote) return i;
  }
  return i;
}

/** Skip a (non-CSS) template literal starting at `start` (the backtick). Returns the closing backtick index. */
function skipTemplate(src: string, start: number): number {
  let i = start + 1;
  for (; i < src.length; i++) {
    if (src[i] === BACKSLASH_CHAR) i++;
    else if (src[i] === BACKTICK_CHAR) return i;
    else if (src[i] === DOLLAR_CHAR && src[i + 1] === BRACE_OPEN_CHAR) {
      i = skipInterpolation(src, i) - 1;
    }
  }
  return i;
}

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
  let end = start + 2;
  while (end < src.length && !(src[end] === ASTERISK_CHAR && src[end + 1] === FORWARD_SLASH_CHAR)) {
    end++;
  }
  if (src[start + 2] === ASTERISK_CHAR && end < src.length) {
    comments.push({ start, end: Math.min(end + 2, src.length) });
  }
  return end + 1;
}

/** Scans a tagged CSS template and records interpolation masks. */
function scanCssTemplate(src: string, start: number, masks: Mask[]): Region {
  let end = start;
  for (; end < src.length; end++) {
    if (src[end] === BACKSLASH_CHAR) end++;
    else if (src[end] === BACKTICK_CHAR) break;
    else if (src[end] === DOLLAR_CHAR && src[end + 1] === BRACE_OPEN_CHAR) {
      const next = skipInterpolation(src, end);
      masks.push({ start: end, end: next });
      end = next - 1;
    }
  }
  return { start, end, host: "js", dialect: "css" };
}

/** Returns the position at the end of a JavaScript line comment. */
function skipLineComment(src: string, start: number): number {
  let end = start;
  while (end < src.length && src[end] !== LINE_FEED_CHAR && src[end] !== CARRIAGE_RETURN_CHAR) {
    end++;
  }
  return end;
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

/**
 * Find `<style …>…</style>` regions in HTML-like sources. Scanning runs over a comment-masked copy (same
 * length, so offsets still map to `src`) so a `<style>` written inside a comment — e.g. a
 * `<!-- move this into a <style> block -->` note — isn't treated as a real opener. Left unmasked, a
 * commented, unclosed `<style>` would pair with the next real `</style>` (or run to end of file) and
 * project the wrong region, silently breaking every check in the document.
 */
function scanHtml(src: string): { regions: Region[] } {
  const regions: Region[] = [];
  const maskedSource = maskComments(src);
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const open = /<style(?=[\s/>])(?<attributes>[^>]*)>/giu as NamedRegExp<
    LocalCaptureNames["index.open"]
  >;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  const closeTag = /<\/style(?=[\s/>])/giu;
  let m = open.exec(maskedSource);
  while (m) {
    const contentStart = m.index + m[0].length;
    closeTag.lastIndex = contentStart;
    const close = closeTag.exec(maskedSource)?.index ?? -1;
    const end = close === -1 ? maskedSource.length : close;
    const { attributes } = m.groups;
    if (attributes === undefined) throw new Error("Style opener is missing its attributes capture");
    const lang = LANG_ATTRIBUTE.exec(attributes)?.groups.language;
    regions.push({ start: contentStart, end, host: "html", dialect: dialectFromLang(lang) });
    open.lastIndex = close === -1 ? maskedSource.length : close;
    m = open.exec(maskedSource);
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

/** Finds the closest preceding doc comment for an embedded region. */
function nearestDocComment(comments: Mask[], start: number): Mask | undefined {
  let best: Mask | undefined;
  for (const comment of comments) {
    if (comment.end <= start && (!best || comment.end > best.end)) best = comment;
  }
  return best;
}

/** Copies or masks a source range, decoding template backticks without changing offsets. */
function writeProjectionRange(
  out: string[],
  source: string,
  range: Mask,
  mask: boolean,
  decodeTemplateBackticks = false,
): void {
  for (let i = range.start; i < range.end && i < source.length; i++) {
    const char = source[i];
    if (decodeTemplateBackticks && isEscapedTemplateBacktick(source, i, range.end)) {
      i = writeEscapedTemplateBacktickRun(out, source, i, range.end) - 1;
      continue;
    }
    out[i] = mask && char !== LINE_FEED_CHAR && char !== CARRIAGE_RETURN_CHAR ? "a" : char;
  }
}

/** Returns whether an escaped backtick starts within the projection range. */
function isEscapedTemplateBacktick(source: string, index: number, limit: number): boolean {
  return (
    source[index] === BACKSLASH_CHAR && source[index + 1] === BACKTICK_CHAR && index + 1 < limit
  );
}

/** Compacts a source run of escaped backticks while padding to keep later offsets unchanged. */
function writeEscapedTemplateBacktickRun(
  out: string[],
  source: string,
  start: number,
  limit: number,
): number {
  let end = start;
  while (source[end] === BACKSLASH_CHAR && source[end + 1] === BACKTICK_CHAR && end + 1 < limit) {
    end += 2;
  }
  const count = (end - start) / 2;
  for (let offset = 0; offset < count; offset++) out[start + offset] = BACKTICK_CHAR;
  for (let offset = count; offset < count * 2; offset++) out[start + offset] = " ";
  return end;
}

/**
 * Project a host source down to a CSS string: same length and line structure, with embedded-CSS
 * regions and outer `/** … *\/` doc comments kept in place, everything else blanked, and JS `${…}`
 * interpolations masked. The result feeds any CSS tool with source-accurate positions.
 *
 * @param source - The complete host-language source.
 * @param opts - Host detection and CSS template tag options.
 * @returns The projected CSS, with source offsets and line breaks preserved.
 */
export function projectCss(source: string, opts: EmbeddedOptions = {}): string {
  const { regions, masks, comments, blanks } = scan(source, opts);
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
  for (const range of blanks) out.fill(" ", range.start, range.end);
  return out.join("");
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

/**
 * Project a host source and parse its cssdoc records. Unless `opts.parse` is provided, the parser is
 * selected from the detected dialects using {@link projectionDialect}.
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
  const parse = opts.parse ?? resolveParser(projectionDialect(source, opts));
  return parseCssDocs(projectCss(source, opts), { ...opts, parse });
}

/**
 * Project a host source and lint its cssdoc records. Unless `opts.parse` is provided, the parser is
 * selected from the detected dialects using {@link projectionDialect}.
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
  const parse = opts.parse ?? resolveParser(projectionDialect(source, opts));
  return lintCssDocs(projectCss(source, opts), { ...opts, parse });
}

// ── consumer class-usage scanning (where component classes are *used* in templates) ───────────────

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
  LocalCaptureNames["index.TAG"]
>;
// Static `class="…"` / `className="…"` — not `:class` / `v-bind:class` (excluded by the lookbehind).
/** Captures static class and className attribute values. */
const STATIC_CLASS =
  /(?<![:\w-])(?:className|class)\s*=\s*(?<quoted>"(?<doubleValue>[^"]*)"|'(?<singleValue>[^']*)')/gu as NamedRegExp<
    LocalCaptureNames["index.STATIC_CLASS"]
  >;
// JSX brace value: `className={ … }` / `class={ … }` (string/template literals inside are class names).
/** Captures a braced JSX class or className expression. */
const JSX_CLASS = /(?<![:\w-])(?:className|class)\s*=\s*\{(?<expression>[^{}]*)\}/gu as NamedRegExp<
  LocalCaptureNames["index.JSX_CLASS"]
>;
// Vue bound value: `:class="…"` / `v-bind:class="…"` (string literals inside the expression).
/** Captures a quoted Vue-bound class expression. */
const VUE_BOUND =
  /(?::class|v-bind:class)\s*=\s*(?<quoted>"(?<doubleValue>[^"]*)"|'(?<singleValue>[^']*)')/gu as NamedRegExp<
    LocalCaptureNames["index.VUE_BOUND"]
  >;
// Svelte directive: `class:name` toggles the class `name`.
/** Captures a Svelte class directive and its class name. */
const SVELTE_CLASS = /\bclass:(?<name>[\w-]+)/gu as NamedRegExp<
  LocalCaptureNames["index.SVELTE_CLASS"]
>;
/** Reuses the shared JavaScript string and template-literal pattern. */
const STRING_LITERAL = new RegExp(
  JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE,
  "gu",
) as typeof JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches non-whitespace class tokens. */
const WORD = new RegExp(NON_WHITESPACE_RUN, "gu");
// Comment forms to blank before scanning, so commented-out markup isn't read as a usage. The `//`
// form guards against `://` (URLs) so a `href="http://…"` isn't mistaken for a line comment.
/** Matches host comment forms to exclude from class-usage scanning. */
const COMMENT_RES = [/<!--[\s\S]*?-->/gu, /\/\*[\s\S]*?\*\//gu, /(?<![:/])\/{2}[^\n]*/gu];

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

/** Collects source offsets for all recognized host comments. */
function commentRanges(source: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const re of COMMENT_RES) {
    for (const match of source.matchAll(re)) {
      const start = match.index ?? 0;
      ranges.push([start, start + match[0].length]);
    }
  }
  return ranges;
}

/** Blanks a comment range while preserving its newlines and offsets. */
function maskCommentRange(out: string[], source: string, start: number, end: number): void {
  for (let index = start; index < end && index < source.length; index++) {
    if (out[index] !== LINE_FEED_CHAR) out[index] = " ";
  }
}

/** Blank every comment's characters to spaces (newlines kept), preserving length and offsets. */
function maskComments(source: string): string {
  const ranges = commentRanges(source);
  if (ranges.length === 0) return source;
  const out = Array.from({ length: source.length }, (_, i) => source[i]);
  for (const [start, end] of ranges) maskCommentRange(out, source, start, end);
  return out.join("");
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
