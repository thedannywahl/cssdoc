/// <reference path="./css-tree-tokenizer.d.ts" />

import type { CssNode, Identifier } from "css-tree";
import generate from "css-tree/generator";
import parseSelector from "css-tree/selector-parser";
import { tokenize, tokenTypes } from "css-tree/tokenizer";
import { ident } from "css-tree/utils";
import walk from "css-tree/walker";

import { cachedNormalization } from "./normalization-cache.ts";

/** Selector-backed member kinds supported by CSS identity normalization. */
export type SelectorMemberKind = "modifier" | "part" | "wrapper" | "state" | "pseudo-element";

/** Represents a valid, invalid, or unsupported normalized selector key. */
export type SelectorKey =
  | { status: "valid"; key: string }
  | { status: "invalid" }
  | { status: "unsupported" };

/**
 * Formats a CSS class selector from its decoded identifier.
 *
 * @param name - Decoded class name.
 * @returns The escaped class selector.
 */
export function classSelector(name: string): string {
  return `.${ident.encode(name)}`;
}

/** Decodes a single CSS identifier, permitting surrounding whitespace and comments. */
export function selectorIdentifier(input: string): string[] | undefined {
  const values: string[] = [];
  let invalid = false;
  tokenize(input, (kind, start, end) => {
    if (kind === tokenTypes.Comment || kind === tokenTypes.WhiteSpace) return;
    if (kind !== tokenTypes.Ident || values.length > 0) invalid = true;
    else values.push(ident.decode(input.slice(start, end)));
  });
  return !invalid && values.length === 1 ? values : undefined;
}

/** Matches ASCII uppercase letters for CSS name normalization. */
const ASCII_UPPER = /[A-Z]/gu;
/** Lowercases ASCII letters without locale-dependent transformations. */
export const asciiLower = (text: string): string =>
  text.replaceAll(ASCII_UPPER, (char) => char.toLowerCase());

/** Tracks unsupported selector syntax and nodes normalized by kind. */
interface SelectorNormalization {
  invalid: boolean;
  unsupported: boolean;
  normalizedRaw: Set<object>;
}

/** Validates and canonicalizes the argument of a state pseudo-class. */
function normalizeStateSelector(node: CssNode, state: SelectorNormalization): void {
  if (node.type !== "PseudoClassSelector" || asciiLower(ident.decode(node.name)) !== "state") {
    return;
  }
  const raw = node.children?.first;
  if (node.children?.size !== 1 || raw?.type !== "Raw") {
    state.invalid = true;
    return;
  }
  const value = selectorIdentifier(raw.value);
  if (!value) {
    state.invalid = true;
    return;
  }
  raw.value = ident.encode(value[0]);
  state.normalizedRaw.add(raw);
}

/** Normalizes one selector AST node or marks it unsupported. */
function normalizeSelectorNode(node: CssNode, state: SelectorNormalization): void {
  normalizeStateSelector(node, state);
  if (isNamedSelectorNode(node)) {
    normalizeSelectorName(node);
  } else if (node.type === "Identifier") {
    normalizeSelectorIdentifier(node, state);
  } else if (node.type === "TypeSelector") {
    normalizeSelectorType(node, state);
  } else if (node.type === "AttributeSelector") {
    normalizeSelectorAttribute(node);
  } else if (node.type === "Raw" && !state.normalizedRaw.has(node)) {
    state.unsupported = true;
  }
}

/** Whether a node is a named selector node. */
function isNamedSelectorNode(
  node: CssNode,
): node is Extract<
  CssNode,
  { type: "ClassSelector" | "IdSelector" | "PseudoClassSelector" | "PseudoElementSelector" }
> {
  return (
    node.type === "ClassSelector" ||
    node.type === "IdSelector" ||
    node.type === "PseudoClassSelector" ||
    node.type === "PseudoElementSelector"
  );
}

/** Marks escaped or namespace type selectors unsupported. */
function normalizeSelectorType(
  node: Extract<CssNode, { type: "TypeSelector" }>,
  state: SelectorNormalization,
): void {
  if (node.name.includes("\\") || node.name.includes("|")) state.unsupported = true;
}

/** Canonicalizes selector names while preserving class and ID case. */
function normalizeSelectorName(
  node: Extract<
    CssNode,
    {
      type: "ClassSelector" | "IdSelector" | "PseudoClassSelector" | "PseudoElementSelector";
    }
  >,
): void {
  const name = ident.decode(node.name);
  node.name = ident.encode(
    node.type === "PseudoClassSelector" || node.type === "PseudoElementSelector"
      ? asciiLower(name)
      : name,
  );
}

/** Decodes and re-encodes an identifier selector node. */
function normalizeSelectorIdentifier(node: Identifier, state: SelectorNormalization): void {
  if (node.name.includes("|")) state.unsupported = true;
  else node.name = ident.encode(ident.decode(node.name));
}

/** Normalizes attribute values, flags, and insensitive comparisons. */
function normalizeSelectorAttribute(node: Extract<CssNode, { type: "AttributeSelector" }>): void {
  if (node.value?.type === "Identifier") {
    node.value = { type: "String", value: ident.decode(node.value.name) };
  }
  if (node.flags) node.flags = asciiLower(node.flags);
  if (node.flags === "i" && node.value?.type === "String") {
    node.value.value = asciiLower(node.value.value);
  }
}

/** Checks selector structure allowed for the requested member kind. */
function isSimpleModifierSelector(node: CssNode | null | undefined): boolean {
  if (node?.type === "PseudoClassSelector" && asciiLower(ident.decode(node.name)) === "is") {
    return false;
  }
  return (
    node?.type === "ClassSelector" ||
    node?.type === "AttributeSelector" ||
    node?.type === "IdSelector" ||
    node?.type === "PseudoClassSelector"
  );
}

/** Checks the selector node kinds accepted for a state subject. */
function isSimpleStateSelector(node: CssNode | null | undefined): boolean {
  return (
    node?.type === "ClassSelector" ||
    node?.type === "AttributeSelector" ||
    node?.type === "PseudoClassSelector"
  );
}

/** Checks selector structure allowed for the requested member kind. */
function validSelectorShape(
  ast: Extract<CssNode, { type: "Selector" }>,
  kind: SelectorMemberKind,
): boolean {
  const { first } = ast.children;
  if (kind === "modifier") return ast.children.size === 1 && isSimpleModifierSelector(first);
  if (kind === "pseudo-element") {
    return ast.children.size === 1 && first?.type === "PseudoElementSelector" && !first.children;
  }
  if (kind === "state") return ast.children.size === 1 && isSimpleStateSelector(first);
  return true;
}

/** Builds a canonical selector key unless normalization is incomplete. */
function normalizedSelectorKey(ast: Extract<CssNode, { type: "Selector" }>): SelectorKey {
  const state: SelectorNormalization = {
    invalid: false,
    unsupported: false,
    normalizedRaw: new Set(),
  };
  walk(ast, (node) => normalizeSelectorNode(node, state));
  if (state.invalid) return { status: "invalid" };
  if (state.unsupported) return { status: "unsupported" };
  return { status: "valid", key: generate(ast) };
}

/** Bounded cache shared by repeated selector identity queries. */
const selectorKeys = new Map<string, SelectorKey>();

/** Parses and canonicalizes one selector-backed member subject. */
function parseSelectorKey(input: string, kind: SelectorMemberKind): SelectorKey {
  try {
    const ast = parseSelector(input, {
      context: "selector",
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "Selector" || ast.children.size === 0 || !validSelectorShape(ast, kind)) {
      return { status: "invalid" };
    }
    return normalizedSelectorKey(ast);
  } catch (error) {
    if (error instanceof SyntaxError) return { status: "invalid" };
    throw error;
  }
}

/** Parses and canonicalizes one selector-backed member subject. */
export function selectorKey(input: string, kind: SelectorMemberKind): SelectorKey {
  const cacheKey = `${kind}\0${input}`;
  return {
    ...cachedNormalization(selectorKeys, cacheKey, () => parseSelectorKey(input, kind), 4096),
  };
}
