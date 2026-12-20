import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname, matchesGlob, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
  NodeTypes,
  parse as parseVue,
  type DirectiveNode,
  type ElementNode,
  type TemplateChildNode,
} from "@vue/compiler-dom";
import { tokenize, tokenTypes } from "css-tree";
import { parseSync } from "oxc-parser";
import { parse as parseCss } from "postcss";
import { parse as parseLess } from "postcss-less";
import { parse as parseScss } from "postcss-scss";

import { fileLineLint, readFileLinePolicy } from "./file-line-policy.mts";

/** Source extensions that the lint and health tools analyze. */
const sourceExtensions = new Set([
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".vue",
]);
/** Separates names in lint-disable comments. */
const directiveSeparator = /[\s,]+/u;

/** Test a comment for either tool's forbidden file-length suppression. */
function forbiddenSuppression(comment: string): boolean {
  if (comment.includes("fallow-ignore-file")) return true;
  const tokens = comment.split(" -- ", 1)[0].split(directiveSeparator);
  return tokens.some((token, index) => {
    if (!token.startsWith("oxlint-disable") && !token.startsWith("eslint-disable")) return false;
    return tokens.slice(index + 1).some((part) => part === "max-lines");
  });
}

/** Avoid parsing source that cannot contain a forbidden directive. */
function hasSuppressionCandidate(source: string): boolean {
  return (
    source.includes("fallow-ignore-file") ||
    (source.includes("max-lines") &&
      (source.includes("oxlint-disable") || source.includes("eslint-disable")))
  );
}

/** Reject parse errors and extract forbidden directives from parsed comments. */
function parsedSuppressions(path: string, parsed: ReturnType<typeof parseSync>): string[] {
  if (parsed.errors.length > 0) {
    throw new Error(`${path}: failed to parse source while checking suppressions.`);
  }
  return parsed.comments
    .filter((comment) => forbiddenSuppression(comment.value))
    .map((comment) => comment.value);
}

/** Parse JavaScript or TypeScript comments without treating strings as directives. */
function scriptSuppressions(path: string, source: string): string[] {
  if (!hasSuppressionCandidate(source)) return [];
  return parsedSuppressions(path, parseSync(path, source));
}

/** Analyze JavaScript expressions embedded in a Vue template. */
function expressionSuppressions(path: string, source: string): string[] {
  if (!hasSuppressionCandidate(source)) return [];
  const expression = parseSync(
    `${path}.tsx`,
    `function __vueExpression() { return (\n${source}\n); }`,
  );
  const parsed =
    expression.errors.length > 0
      ? parseSync(`${path}.tsx`, `function __vueExpression() {\n${source}\n}`)
      : expression;
  return parsedSuppressions(path, parsed);
}

/** Read the declared language of an SFC block. */
function blockLanguage(node: ElementNode): string | undefined {
  const attr = node.props.find((prop) => prop.type === NodeTypes.ATTRIBUTE && prop.name === "lang");
  return attr?.type === NodeTypes.ATTRIBUTE ? attr.value?.content : undefined;
}

/** Handle v-for's Vue-specific aliases separately from its iterable expression. */
function forSuppressions(path: string, prop: DirectiveNode): string[] {
  if (!prop.forParseResult || prop.exp?.type !== NodeTypes.SIMPLE_EXPRESSION) {
    throw new Error(`${path}: failed to parse a v-for expression while checking suppressions.`);
  }
  const expressions = [
    prop.forParseResult.value,
    prop.forParseResult.key,
    prop.forParseResult.index,
    prop.forParseResult.source,
  ].filter((part) => part !== undefined);
  let remainder = prop.exp.loc.source;
  for (const expression of [...expressions].toReversed()) {
    const start = expression.loc.start.offset - prop.exp.loc.start.offset;
    const end = expression.loc.end.offset - prop.exp.loc.start.offset;
    remainder = `${remainder.slice(0, start)}${" ".repeat(end - start)}${remainder.slice(end)}`;
  }
  if (hasSuppressionCandidate(remainder)) {
    throw new Error(`${path}: review a v-for separator while checking suppressions.`);
  }
  return expressions.flatMap((expression) => expressionSuppressions(path, expression.loc.source));
}

/** Analyze JavaScript in dynamic directive arguments and values. */
function vueDirectiveSuppressions(path: string, prop: DirectiveNode): string[] {
  if (prop.name === "for" && prop.exp?.type === NodeTypes.SIMPLE_EXPRESSION) {
    return hasSuppressionCandidate(prop.exp.content) ? forSuppressions(path, prop) : [];
  }
  return [prop.arg, prop.exp].flatMap((expression) =>
    expression?.type === NodeTypes.SIMPLE_EXPRESSION && !expression.isStatic
      ? expressionSuppressions(path, expression.content)
      : [],
  );
}

/** Analyze raw SFC blocks before walking template syntax. */
function vueBlockSuppressions(path: string, node: ElementNode): string[] {
  const body = node.innerLoc?.source ?? "";
  if (!hasSuppressionCandidate(body)) return [];
  const lang = blockLanguage(node);
  if (node.tag === "script") {
    return vueScriptSuppressions(path, body, lang);
  }
  if (node.tag === "style") {
    return vueStyleSuppressions(path, body, lang);
  }
  throw new Error(`${path}: unsupported Vue block or template language.`);
}

/** Parse a supported SFC script language. */
function vueScriptSuppressions(path: string, body: string, lang: string | undefined): string[] {
  if (lang && !["js", "jsx", "ts", "tsx"].includes(lang)) {
    throw new Error(`${path}: unsupported Vue script language ${lang}.`);
  }
  return scriptSuppressions(`${path}.${lang ?? "js"}`, body);
}

/** Validate a style block before scanning its tokens. */
function validateVueStyle(path: string, body: string, lang: string | undefined): void {
  if (lang && !["css", "scss", "less"].includes(lang)) {
    throw new Error(`${path}: unsupported Vue style language ${lang}.`);
  }
  if (
    (lang === "scss" && body.includes("#{")) ||
    (lang === "less" && (body.includes("@{") || body.includes("${") || body.includes("`")))
  ) {
    throw new Error(`${path}: review Vue ${lang} interpolation while checking suppressions.`);
  }
  if (lang === "scss") parseScss(body, { from: path });
  else if (lang === "less") parseLess(body);
  else parseCss(body, { from: path });
}

/** Read a line comment, stopping before malformed contents can consume later lines. */
function styleLineComment(body: string, start: number, comments: string[]): number {
  let end = start + 2;
  while (end < body.length && !["\n", "\r", "\f"].includes(body[end])) end++;
  const comment = body.slice(start + 2, end);
  if (forbiddenSuppression(comment)) comments.push(comment);
  return end;
}

/** Parse comments in styles while preserving quoted text and URLs. */
function vueStyleSuppressions(path: string, body: string, lang: string | undefined): string[] {
  validateVueStyle(path, body, lang);
  const comments: string[] = [];
  const stop = new Error("line comment");
  let offset = 0;
  const lineComments = lang === "scss" || lang === "less";
  function visitToken(type: number, start: number, end: number): number | undefined {
    if (
      (type === tokenTypes.BadUrl || type === tokenTypes.BadString) &&
      hasSuppressionCandidate(body.slice(start, end))
    ) {
      throw new Error(`${path}: review malformed Vue style tokens while checking suppressions.`);
    }
    if (lineComments && type === tokenTypes.Delim && body.slice(start, start + 2) === "//") {
      return styleLineComment(body, start, comments);
    }
    if (type === tokenTypes.Comment) {
      const comment = body.slice(start + 2, end - 2);
      if (forbiddenSuppression(comment)) comments.push(comment);
    }
    return undefined;
  }
  while (offset < body.length) {
    const segmentOffset = offset;
    const state = { nextOffset: body.length };
    try {
      tokenize(body.slice(segmentOffset), (type, relativeStart, relativeEnd) => {
        const start = relativeStart + segmentOffset;
        const end = relativeEnd + segmentOffset;
        const nextOffset = visitToken(type, start, end);
        if (nextOffset !== undefined) {
          state.nextOffset = nextOffset;
          throw stop;
        }
      });
    } catch (error) {
      if (error !== stop) throw error;
    }
    offset = state.nextOffset;
  }
  return comments;
}

/** Analyze interpolations and template comment nodes. */
function vueTextSuppressions(path: string, node: TemplateChildNode): string[] {
  if (node.type === NodeTypes.COMMENT) {
    return forbiddenSuppression(node.content) ? [node.content] : [];
  }
  if (node.type === NodeTypes.INTERPOLATION && node.content.type === NodeTypes.SIMPLE_EXPRESSION) {
    return expressionSuppressions(path, node.content.content);
  }
  return [];
}

/** Analyze Vue template comments, expressions, and embedded blocks. */
function vueSuppressions(path: string, source: string): string[] {
  const ast = parseVue(source, {
    parseMode: "sfc",
    comments: true,
    prefixIdentifiers: true,
    expressionPlugins: ["typescript"],
  });
  const result: string[] = [];
  function visit(node: TemplateChildNode, topLevel: boolean): void {
    if (node.type !== NodeTypes.ELEMENT) {
      result.push(...vueTextSuppressions(path, node));
      return;
    }
    const lang = blockLanguage(node);
    if (topLevel && (node.tag !== "template" || (lang && lang !== "html"))) {
      result.push(...vueBlockSuppressions(path, node));
      return;
    }
    for (const prop of node.props) {
      if (prop.type !== NodeTypes.DIRECTIVE) continue;
      result.push(...vueDirectiveSuppressions(path, prop));
    }
    for (const child of node.children) visit(child, false);
  }
  for (const child of ast.children) visit(child, true);
  return result;
}

/** Find forbidden directives in a source file without treating string literals as comments. */
export function sourceSuppressions(path: string, source: string): string[] {
  if (!hasSuppressionCandidate(source)) return [];
  return extname(path) === ".vue"
    ? vueSuppressions(path, source)
    : scriptSuppressions(path, source);
}

/** Normalize Oxlint's printed severity names. */
function normalizedRule(rule: unknown): unknown {
  if (Array.isArray(rule)) {
    const values: unknown[] = rule;
    const [severity, ...options] = values;
    return [normalizedRule(severity), ...options];
  }
  return rule === "off" ? "allow" : rule === "error" ? "deny" : rule;
}

/** Verify the effective Oxlint rules match the Fallow-derived policy in order. */
export function checkLintConfig(
  actual: unknown,
  policy: ReturnType<typeof readFileLinePolicy>,
): void {
  if (
    actual === null ||
    typeof actual !== "object" ||
    !("rules" in actual) ||
    !("overrides" in actual)
  ) {
    throw new Error("Resolved Oxlint configuration is missing rules or overrides.");
  }
  if (
    actual.rules === null ||
    typeof actual.rules !== "object" ||
    !Array.isArray(actual.overrides)
  ) {
    throw new Error("Resolved Oxlint configuration has invalid rules or overrides.");
  }
  const expected = fileLineLint(policy);
  const rule = "max-lines" in actual.rules ? actual.rules["max-lines"] : undefined;
  const overrides: unknown[] = actual.overrides;
  const actualOverrides = overrides.flatMap((entry: unknown) => {
    if (entry === null || typeof entry !== "object" || !("rules" in entry) || !("files" in entry)) {
      return [];
    }
    if (entry.rules === null || typeof entry.rules !== "object" || !("max-lines" in entry.rules)) {
      return [];
    }
    return [{ files: entry.files, rule: entry.rules["max-lines"] }];
  });
  const expectedOverrides = expected.overrides.map((entry) => ({
    files: entry.files,
    rule: normalizedRule(entry.rules?.["max-lines"]),
  }));
  if (
    JSON.stringify(rule) !== JSON.stringify(normalizedRule(expected.rule)) ||
    JSON.stringify(actualOverrides) !== JSON.stringify(expectedOverrides)
  ) {
    throw new Error("Resolved Oxlint file-length rules do not match the Fallow policy.");
  }
}

/** Ensure per-file exceptions are narrow, necessary, and shrink with their files. */
export function checkFileLineExceptions(
  policy: ReturnType<typeof readFileLinePolicy>,
  files: readonly string[],
  read: (path: string) => string,
): void {
  const baseline = policy.overrides.filter(
    ({ files: patterns }) =>
      (patterns.includes("**/tests/**") &&
        patterns.every(
          (pattern) =>
            pattern === "**/tests/**" ||
            (pattern.startsWith("**/*") &&
              (pattern.endsWith(".test.*") || pattern.endsWith(".spec.*"))),
        )) ||
      JSON.stringify(patterns) === JSON.stringify(["**/generated/**"]),
  );
  for (const override of policy.overrides) {
    if (baseline.includes(override)) continue;
    checkFileLineException(override, baseline, policy.limit, files, read);
  }
}

/** Finds the exact tracked files covered by one line-length exception. */
function exceptionMatches(
  override: ReturnType<typeof readFileLinePolicy>["overrides"][number],
  files: readonly string[],
): string[] {
  return files.filter((file) => override.files.some((pattern) => matchesGlob(file, pattern)));
}

/** Check one exception against the tracked file and its applicable baseline. */
function checkFileLineException(
  override: ReturnType<typeof readFileLinePolicy>["overrides"][number],
  baseline: ReturnType<typeof readFileLinePolicy>["overrides"],
  limit: number,
  files: readonly string[],
  read: (path: string) => string,
): void {
  const matches = exceptionMatches(override, files);
  if (override.files.length !== 1 || matches.length !== 1 || override.files[0] !== matches[0]) {
    throw new Error(
      `A file-length exception must name exactly one tracked file: ${override.files.join(", ")}.`,
    );
  }
  const file = matches[0];
  let baseLimit = limit;
  for (const entry of baseline) {
    if (entry.files.some((pattern) => matchesGlob(file, pattern))) baseLimit = entry.limit;
  }
  const source = read(file);
  const lines = source.length === 0 ? 0 : source.split("\n").length - Number(source.endsWith("\n"));
  if (
    baseLimit === 0 ||
    lines <= baseLimit ||
    override.limit !== Math.ceil(lines / 50) * 50 ||
    (baseLimit === limit && lines > 1200)
  ) {
    throw new Error(`Invalid file-length exception for ${file}.`);
  }
}

/** Check tracked source comments and the live Oxlint configuration. */
export function checkFileLines(): void {
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
  const failures = files
    .filter((file) => sourceExtensions.has(extname(file)))
    .flatMap((file) => sourceSuppressions(file, readFileSync(file, "utf8")).map(() => file));
  if (failures.length > 0) {
    throw new Error(`Forbidden file-length suppressions: ${failures.join(", ")}`);
  }
  const lint: unknown = JSON.parse(
    execFileSync("vp", ["lint", "--print-config"], { encoding: "utf8" }),
  );
  const policy = readFileLinePolicy();
  checkLintConfig(lint, policy);
  checkFileLineExceptions(policy, files, (path) => readFileSync(path, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  checkFileLines();
}
