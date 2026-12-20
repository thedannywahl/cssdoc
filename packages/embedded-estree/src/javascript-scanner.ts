import type {
  JavaScriptCssScan,
  JavaScriptCssScanner,
  JavaScriptSourceRange,
} from "@cssdoc/embedded";

import {
  isEstreeNode,
  nodeRange,
  walkEstree,
  type EstreeNode,
  type EstreeProgram,
} from "./estree.ts";

/** Follows static member and call chains to their tag identifier. */
function tagName(tag: unknown): string | undefined {
  if (!isEstreeNode(tag)) return undefined;
  if (tag.type === "Identifier" && typeof tag.name === "string") return tag.name;
  if (tag.type === "MemberExpression" && tag.computed === false) return tagName(tag.object);
  if (tag.type === "CallExpression") return tagName(tag.callee);
  if (tag.type === "TSInstantiationExpression") return tagName(tag.expression);
  return undefined;
}

/** Reads the required source range of an ESTree node. */
function requiredRange(value: unknown): JavaScriptSourceRange {
  if (!isEstreeNode(value)) throw new TypeError("Template scanner requires ESTree nodes.");
  const range = nodeRange(value);
  if (!range || !Number.isSafeInteger(range.start) || !Number.isSafeInteger(range.end)) {
    throw new TypeError("Template scanner requires UTF-16 source offsets.");
  }
  return range;
}

/** Finds the interpolation opener without mistaking escaped `${` text for syntax. */
function interpolationStart(source: string, previousEnd: number, valueStart: number): number {
  for (
    let index = Math.min(previousEnd, valueStart);
    index >= 0 && index >= previousEnd - 2;
    index--
  ) {
    if (!source.startsWith("${", index)) continue;
    let backslashes = 0;
    for (let cursor = index - 1; cursor >= 0 && source[cursor] === "\\"; cursor--) backslashes++;
    if (backslashes % 2 === 0) return index;
  }
  return source.slice(previousEnd - 2, previousEnd) === "${" ? previousEnd - 2 : previousEnd;
}

/** Finds the matching interpolation close while skipping quoted and comment text. */
/* eslint-disable complexity -- Lexical scanning needs separate quote, comment, and brace branches. */
function interpolationEnd(source: string, start: number, nextStart: number): number {
  let depth = 1;
  let quote: '"' | "'" | "`" | undefined;
  let end = start + 2;
  for (; end < nextStart && end < source.length; end++) {
    const char = source[end];
    if (quote) {
      if (char === "\\") {
        end++;
      } else if (char === quote) {
        quote = undefined;
      }
      continue;
    }
    if (char === "/" && source[end + 1] === "*") {
      const close = source.indexOf("*/", end + 2);
      if (close === -1 || close >= nextStart) break;
      end = close + 1;
      continue;
    }
    if (char === "/" && source[end + 1] === "/") {
      const newline = source.indexOf("\n", end + 2);
      if (newline === -1) break;
      end = newline;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
    } else if (char === "{") {
      depth++;
    } else if (char === "}") {
      depth--;
      if (depth === 0) break;
    }
  }
  return end < source.length && source[end] === "}" ? end + 1 : nextStart;
}
/* eslint-enable complexity -- Lexical interpolation scanner. */

/** Reads a delimiter position from Babel or Oxc template-element offsets. */
function interpolationRange(
  source: string,
  left: unknown,
  right: unknown,
  expression: unknown,
): JavaScriptSourceRange {
  const previous = requiredRange(left);
  const next = requiredRange(right);
  const value = requiredRange(expression);
  const start = interpolationStart(source, previous.end, value.start);
  const end = interpolationEnd(source, start, next.start);
  if (
    !source.startsWith("${", start) ||
    source[end - 1] !== "}" ||
    value.start < start + 2 ||
    value.end > end - 1
  ) {
    throw new TypeError("ESTree template offsets do not match the JavaScript source.");
  }
  return { start, end };
}

/** Extracts a single tagged template and its direct interpolation ranges. */
function templateScan(
  source: string,
  node: EstreeNode,
  tags: ReadonlySet<string>,
): JavaScriptCssScan | undefined {
  if (node.type !== "TaggedTemplateExpression") return undefined;
  const name = tagName(node.tag);
  if (!name || !tags.has(name)) return undefined;
  if (!isEstreeNode(node.quasi)) throw new TypeError("Template scanner requires a template node.");
  const template = node.quasi;
  if (!Array.isArray(template.quasis) || !Array.isArray(template.expressions)) {
    throw new TypeError("Template scanner requires quasis and expressions.");
  }
  if (template.quasis.length !== template.expressions.length + 1) {
    throw new TypeError("Template scanner requires one more quasi than expressions.");
  }
  const { quasis } = template;
  const { start, end } = requiredRange(template);
  if (source[start] !== "`" || source[end - 1] !== "`") {
    throw new TypeError("ESTree template offsets do not match the JavaScript source.");
  }
  return {
    regions: [{ start: start + 1, end: end - 1, host: "js", dialect: "css" }],
    masks: template.expressions.map((expression: unknown, index: number) =>
      interpolationRange(source, quasis[index], quasis[index + 1], expression),
    ),
    comments: [],
  };
}

/** Retains only complete doc comments outside the selected CSS template regions. */
function docComments(
  source: string,
  comments: readonly unknown[],
  regions: JavaScriptCssScan["regions"],
): JavaScriptSourceRange[] {
  const ranges = comments
    .flatMap((comment): JavaScriptSourceRange[] => {
      if (!isEstreeNode(comment) || !["Block", "CommentBlock"].includes(comment.type)) return [];
      const range = requiredRange(comment);
      return source.startsWith("/**", range.start) ? [range] : [];
    })
    .sort((a, b) => a.start - b.start);
  let index = 0;
  return ranges.filter((range) => {
    while (index < regions.length && regions[index].end <= range.start) index++;
    const region = regions.at(index);
    return region === undefined || range.start < region.start || range.end > region.end;
  });
}

/**
 * Create a scanner from an ESTree program and its parser-provided comments.
 *
 * Both arguments must describe the same source passed to the returned scanner. Tagged CSS
 * templates inside another CSS template's interpolation remain part of that interpolation.
 *
 * @param program - A JavaScript or TypeScript ESTree program.
 * @param comments - The parser's source-ordered comment nodes.
 * @returns A scanner suitable for `EmbeddedOptions.scanJavaScript`.
 */
export function createEstreeJavaScriptScanner(
  program: EstreeProgram,
  comments: readonly unknown[],
): JavaScriptCssScanner {
  return (source, configuredTags) => {
    const tags = new Set(configuredTags);
    const templates: JavaScriptCssScan[] = [];
    walkEstree(program, (node) => {
      const template = templateScan(source, node, tags);
      if (template) templates.push(template);
    });
    templates.sort(
      (a, b) => a.regions[0].start - b.regions[0].start || b.regions[0].end - a.regions[0].end,
    );
    const result: JavaScriptCssScan = { regions: [], masks: [], comments: [] };
    for (const template of templates) {
      const region = template.regions[0];
      const previous = result.regions.at(-1);
      if (previous && region.end <= previous.end) continue;
      if (previous && region.start < previous.end) {
        throw new TypeError("ESTree CSS template ranges overlap.");
      }
      result.regions.push(region);
      result.masks.push(...template.masks);
    }
    result.comments = docComments(source, comments, result.regions);
    return result;
  };
}
