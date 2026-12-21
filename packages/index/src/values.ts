import {
  hasDynamicDeclarationName,
  hasDynamicDeclarationValue,
  hasDynamicInterpolation,
  validateInterpolationRanges,
  type CssInterpolationRange,
} from "@cssdoc/core";
import { maskLeadingBom } from "@cssdoc/core/lite";
import { parse as parsePostcss } from "postcss";
import valueParser from "postcss-value-parser";

import type {
  CssValueSites,
  DynamicDeclaration,
  DynamicPropertyAssignment,
  PropertyAssignment,
  PropertyUsage,
} from "./model-types.ts";
import { spanOf } from "./source-spans.ts";

/** Reads the custom-property name and fallback from a parsed var() function. */
function varArguments(
  node: valueParser.FunctionNode,
): { name: string; fallback?: string } | undefined {
  const name = node.nodes.find((item) => item.type === "word")?.value;
  if (!name?.startsWith("--")) return undefined;
  const comma = node.nodes.findIndex((item) => item.type === "div" && item.value === ",");
  const fallback =
    comma === -1 ? undefined : valueParser.stringify(node.nodes.slice(comma + 1)).trim();
  return { name, fallback };
}

/**
 * Follow the `var()` references in `value` through `values` to a terminal literal — the resolution a
 * browser's dev tools show. Uses a `var(--x, fallback)` fallback when `--x` is undefined, and leaves a
 * reference in place on an unknown property or a cycle (so the output degrades to the furthest it could
 * reach rather than looping).
 */
export function resolveValue(
  value: string,
  values: ReadonlyMap<string, string>,
  seen: Set<string>,
): string {
  if (!value.includes("var(")) return value;
  const parsed = valueParser(value);
  parsed.walk((node, index, nodes) => {
    if (node.type !== "function" || node.value !== "var") return undefined;
    const args = varArguments(node);
    if (!args) return false;
    const { name, fallback } = args;
    const declared = seen.has(name) ? undefined : values.get(name);
    const target = declared ?? fallback;
    if (target !== undefined) {
      const visited = declared === undefined ? seen : new Set([...seen, name]);
      nodes[index] = {
        type: "word",
        value: resolveValue(target, values, visited),
        sourceIndex: node.sourceIndex,
        sourceEndIndex: node.sourceEndIndex,
      };
    }
    return false; // never descend into a var()'s own arguments
  });
  return valueParser.stringify(parsed.nodes);
}

/** Whether a CSS value node is only whitespace or a comment. */
function isCssValueWhitespace(node: ReturnType<typeof valueParser>["nodes"][number]): boolean {
  return node.type === "space" || node.type === "comment";
}

/** Whether a CSS value delimiter ignores whitespace on both sides. */
function isWhitespaceInsensitiveDelimiter(
  node: ReturnType<typeof valueParser>["nodes"][number],
): boolean {
  return node.type === "div" && (node.value === "," || node.value === "/");
}

/** Serializes one value node while normalizing nested CSS functions. */
function normalizedCssValueNode(node: ReturnType<typeof valueParser>["nodes"][number]): string {
  if (node.type === "function") {
    return `${node.value}(${normalizeCssValueNodes(node.nodes)})`;
  }
  return node.type === "string" ? valueParser.stringify(node) : node.value;
}

/** Whether adjacent CSS tokens need one whitespace separator. */
function hasCssTokenSeparator(output: string, token: string): boolean {
  return Boolean(
    output && !output.endsWith("(") && !output.endsWith("[") && token !== ")" && token !== "]",
  );
}

/** Normalizes insignificant whitespace in a custom property's CSS initial value. */
function normalizeCssValueNodes(nodes: ReturnType<typeof valueParser>["nodes"]): string {
  const state = { result: "", pendingSpace: false };
  for (const node of nodes) {
    appendNormalizedCssValueNode(state, node);
  }
  return state.result.trimEnd();
}

/** Appends one CSS value node while preserving necessary token separation. */
function appendNormalizedCssValueNode(
  state: { result: string; pendingSpace: boolean },
  node: ReturnType<typeof valueParser>["nodes"][number],
): void {
  if (isCssValueWhitespace(node)) {
    state.pendingSpace = true;
    return;
  }
  if (isWhitespaceInsensitiveDelimiter(node)) {
    state.result = state.result.trimEnd() + node.value;
    state.pendingSpace = false;
    return;
  }
  if ("before" in node && node.before) state.pendingSpace = true;
  const token = normalizedCssValueNode(node);
  if (state.pendingSpace && hasCssTokenSeparator(state.result, token)) state.result += " ";
  state.result += token;
  state.pendingSpace = node.type === "div" && Boolean(node.after);
}

/** Normalizes insignificant whitespace in a custom property's CSS initial value. */
export function normalizeCssPropertyValue(value: string): string {
  return normalizeCssValueNodes(valueParser(value).nodes).trim();
}

/**
 * Extract custom-property assignments (`--name: value`) and `var(--name, fallback)` references from
 * CSS. Parsing lives here — the CSS-parsing package — so the linters and the language server share one
 * extractor for the value-validation rules.
 *
 * @param css - The CSS source.
 * @param options - An optional CSS parser; defaults to PostCSS.
 * @returns The assignments and `var(…)` usages found.
 */
export function cssValueSites(
  css: string,
  options: {
    parse?: (css: string) => ReturnType<typeof parsePostcss>;
    interpolations?: readonly CssInterpolationRange[];
  } = {},
): CssValueSites {
  const assignments: PropertyAssignment[] = [];
  const dynamicAssignments: DynamicPropertyAssignment[] = [];
  const dynamicDeclarations: DynamicDeclaration[] = [];
  const usages: PropertyUsage[] = [];
  validateInterpolationRanges(css, options.interpolations);
  const root = (options.parse ?? parsePostcss)(maskLeadingBom(css));
  root.walkDecls((decl) => {
    if (hasDynamicInterpolation(decl, options.interpolations)) {
      if (hasDynamicDeclarationName(decl, options.interpolations)) return;
      const site = { name: decl.prop, loc: spanOf(decl) };
      if (hasDynamicDeclarationValue(decl, options.interpolations)) dynamicDeclarations.push(site);
      if (decl.prop.startsWith("--")) dynamicAssignments.push({ ...site });
      return;
    }
    const loc = spanOf(decl);
    if (decl.prop.startsWith("--")) {
      assignments.push({ name: decl.prop, value: decl.value, loc });
    }
    if (decl.value.includes("var(")) {
      valueParser(decl.value).walk((node) => {
        if (node.type !== "function" || node.value !== "var") return;
        const args = varArguments(node);
        if (!args) return;
        usages.push({ name: args.name, fallback: args.fallback || undefined, loc });
      });
    }
  });
  return {
    assignments,
    usages,
    ...(dynamicAssignments.length > 0 ? { dynamicAssignments } : {}),
    ...(dynamicDeclarations.length > 0 ? { dynamicDeclarations } : {}),
  };
}
