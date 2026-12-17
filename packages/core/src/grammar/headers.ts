import {
  CSSDOC_SELECTOR_TOKEN,
  DOT_CHAR,
  POUND_CHAR,
  BRACKET_OPEN_CHAR,
  BRACKET_CLOSE_CHAR,
  LEADING_DOT,
  LEADING_BRACKET,
  TRAILING_BRACKET,
  LINE_ENDING as FIRST_LINE_END,
  type NamedRegExp,
} from "@cssdoc/regex";
import parse from "css-tree/selector-parser";
import { ident } from "css-tree/utils";

import type { CssDocConfiguration } from "../configuration.ts";
import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import { isCssIdentifier } from "../identifier.ts";
import { type scanInlineMetadata, scanSelectorHeaderMetadata, type InlineTag } from "../inline.ts";
import type { StructureNode } from "../model.ts";
import { analyzeDocCommentHeader, finalSelectorCompound } from "../structure-boundaries.ts";
import type { DocModifier, ParsedDoc } from "./model.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures an attribute selector name before its value operator. */
const SELECTOR_ATTR_KEY = /^\[(?<name>[^=\s~^$*|[\]]+)/u as NamedRegExp<
  LocalCaptureNames["grammar/headers.SELECTOR_ATTR_KEY"]
>;
/** Matches leading non-word characters before an identifier. */
const LEADING_NON_WORD: RegExp = /^\W+/u;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches a prose separator at the start of a description. */
export const DESCRIPTION_MARKER: RegExp = /^(?:—|-)(?=\s|$)\s*/u;
/** Matches a whitespace character. */
const WHITESPACE: RegExp = /\s/u;
/** Matches a complete selector token at an argument start. */
export const SELECTOR: RegExp = new RegExp(`^(?:${CSSDOC_SELECTOR_TOKEN.source})`, "u");
/** Normalize the selector prefixes common to part and modifier keys. */
function simpleSelectorName(sel: string): string | undefined {
  if (sel.startsWith(DOT_CHAR)) return sel.slice(1);
  if (sel.startsWith(POUND_CHAR)) return sel.slice(1);
  if (sel.startsWith(":host")) return "host";
  return undefined;
}

/**
 * Derive a short human-readable name from any CSS simple selector — the key used to store and look up
 * `@part`, `@wrapper`, and similar tags keyed by element identity rather than full modifier expression.
 */
export function deriveSelectorName(sel: string): string {
  const simple = simpleSelectorName(sel);
  if (simple !== undefined) return simple;

  const attrKey = SELECTOR_ATTR_KEY.exec(sel)?.groups.name;
  if (attrKey) return attrKey;

  return sel.replace(LEADING_NON_WORD, "") || sel;
}

/** Returns the names and selectors of nodes in a structure tree and its variants. */
export function structureSelectorOccurrences(nodes: readonly StructureNode[]): Array<{
  /** Documentation or derived name. */
  name: string;
  /** Original structure selector. */
  selector: string;
}> {
  return nodes.flatMap((node) => [
    ...(node.selector
      ? [{ name: node.name ?? deriveSelectorName(node.selector), selector: node.selector }]
      : []),
    ...structureSelectorOccurrences(node.children),
    ...(node.variants ?? []).flatMap((variant) => structureSelectorOccurrences(variant.nodes)),
  ]);
}

/**
 * Derive the modifier key from a CSS selector token — the form that matches AST-extracted modifier names.
 * Class and bare names strip the leading dot; attribute selectors strip outer brackets (inner content
 * is the convention-normalized form); IDs and `:host` strip their prefix.
 */
function deriveModifierKey(sel: string): string {
  const simple = simpleSelectorName(sel);
  if (simple !== undefined) return simple;
  if (sel.startsWith(BRACKET_OPEN_CHAR) && sel.endsWith(BRACKET_CLOSE_CHAR)) {
    return sel.slice(1, -1);
  }
  return sel;
}

/** Split a CSS subject from prose using the shared top-level tag-line divider. */
export function splitQuery(
  rest: string,
  cssSubject = true,
): { query: string; description?: string } {
  const lineEnd = rest.search(FIRST_LINE_END);
  const header = analyzeDocCommentHeader(
    rest.slice(0, lineEnd < 0 ? undefined : lineEnd),
    0,
    cssSubject,
  );
  if (header) {
    return {
      query: rest.slice(0, header.dividerStart).trim(),
      description: rest.slice(header.proseStart).trim(),
    };
  }
  return { query: rest.trim() };
}

/** Removes selector framing from a canonical reference. */
function normalizeCanonical(value: string): string {
  return value.replace(LEADING_DOT, "").replace(LEADING_BRACKET, "").replace(TRAILING_BRACKET, "");
}

/** Recognizes standalone modifier metadata after a selector. */
function isModifierMetadata(
  tag: ReturnType<typeof scanInlineMetadata>[number],
  tail: string,
): boolean {
  return (
    tag.closed &&
    ["interaction", "global", "deprecated", "replacement", "alias"].includes(tag.tag) &&
    (tag.start === 0 || WHITESPACE.test(tail[tag.start - 1])) &&
    (tag.end === tail.length || WHITESPACE.test(tail[tag.end]))
  );
}

/** Converts validated modifier header values to model fields. */
function modifierMetadata(values: ReadonlyMap<string, string>): DocModifier {
  const deprecated = values.get("deprecated") === "";
  const replacement = values.get("replacement");
  const alias = values.get("alias");
  return {
    ...(values.get("interaction") === "" ? { interaction: true } : {}),
    ...(values.get("global") === "" ? { global: true } : {}),
    ...(deprecated ? { deprecatedFlag: true } : {}),
    ...(deprecated && replacement
      ? { deprecatedCanonical: normalizeCanonical(replacement), deprecatedTarget: replacement }
      : {}),
    ...(alias ? { aliasCanonical: normalizeCanonical(alias), aliasTarget: alias } : {}),
  };
}

/** Returns the first-line selector header without its prose. */
function selectorHeaderText(rest: string): string {
  const firstLineEnd = rest.search(FIRST_LINE_END);
  const firstLine = rest.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  const headerEnd = analyzeDocCommentHeader(firstLine, 0)?.dividerStart ?? firstLine.length;
  return firstLine.slice(0, headerEnd);
}

/** Removes scanned metadata ranges while preserving all other text. */
export function removeHeaderMetadata(text: string, tags: readonly InlineTag[]): string {
  let result = text;
  for (const tag of tags.toReversed()) {
    result = `${result.slice(0, tag.start)}${result.slice(tag.end)}`;
  }
  return result;
}

/** Checks that metadata is separated from its subject and neighboring header text. */
function isSeparatedHeaderMetadata(tag: InlineTag, header: string): boolean {
  return (
    tag.closed &&
    tag.start > 0 &&
    WHITESPACE.test(header[tag.start - 1]) &&
    (tag.end === header.length || WHITESPACE.test(header[tag.end]))
  );
}

/** Reads modifier metadata only after the CSS subject and before the prose divider. */
export function modifierHeader(
  rest: string,
  configuration?: CssDocConfiguration,
): { text: string; metadata: DocModifier; hasMetadata: boolean } {
  const selector = SELECTOR.exec(rest)?.[0];
  if (!selector) return { text: rest, metadata: {}, hasMetadata: false };
  const header = selectorHeaderText(rest);
  const tags = scanSelectorHeaderMetadata(header, configuration).filter(
    (tag) => tag.start >= selector.length && isModifierMetadata(tag, header),
  );
  const values = new Map<string, string>();
  for (const tag of tags) {
    if (!values.has(tag.tag)) values.set(tag.tag, header.slice(tag.nameEnd, tag.end - 1).trim());
  }
  return {
    text: removeHeaderMetadata(rest, tags),
    metadata: modifierMetadata(values),
    hasMetadata: tags.length > 0,
  };
}

/** Removes a top-level documentation-name annotation without touching CSS strings or functions. */
function selectorDocumentationName(
  rest: string,
  configuration?: CssDocConfiguration,
): { text: string; name?: string } {
  const header = selectorHeaderText(rest);
  const tags = scanSelectorHeaderMetadata(header, configuration).filter(
    (tag) => tag.tag === "as" && isSeparatedHeaderMetadata(tag, header),
  );
  const first = tags[0];
  const value =
    first === undefined || !first.closed ? "" : header.slice(first.nameEnd, first.end - 1).trim();
  const name = isCssIdentifier(value) ? value : undefined;
  return { text: removeHeaderMetadata(rest, tags), name };
}

/** Parses a part header while retaining an explicit documentation name. */
export function parsePartArg(
  rest: string,
  configuration?: CssDocConfiguration,
): { selector: string; name: string; description?: string; explicitName?: string } {
  const named = selectorDocumentationName(rest, configuration);
  const { query: selector, description: parsedDescription } = splitQuery(named.text);
  const description = parsedDescription || undefined;
  const finalSeg = finalSelectorCompound(selector) || selector;
  return {
    selector,
    name: named.name ?? deriveSelectorName(finalSeg),
    description,
    ...(named.name === undefined ? {} : { explicitName: named.name }),
  };
}

/**
 * Reads a part-qualified pseudo-element without interpreting nested selector arguments.
 *
 * @param rest - The subject and optional documentation metadata or prose.
 * @param configuration - The active tag configuration.
 * @returns The qualified subject, or undefined for an unqualified or invalid subject.
 */
export function parsePartPseudoArg(
  rest: string,
  configuration?: CssDocConfiguration,
): NonNullable<ParsedDoc["partPseudoElements"]>[number] | undefined {
  const { selector, explicitName, description } = parsePartArg(rest, configuration);
  try {
    const ast = parse(selector, {
      context: "selector",
      positions: true,
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "Selector") return undefined;
    const pseudo = ast.children.last;
    if (pseudo?.type !== "PseudoElementSelector" || pseudo.children) return undefined;
    if (!pseudo.loc) throw new Error("Pseudo-element selector source positions are missing.");
    const owner = selector.slice(0, pseudo.loc.start.offset).trimEnd();
    if (!owner) return undefined;
    return {
      owner,
      pseudo: ident.decode(pseudo.name),
      selector,
      ...(explicitName ? { name: explicitName } : {}),
      ...(description ? { description } : {}),
    };
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/**
 * Parses a part-qualified state while leaving single root-state selectors unqualified.
 *
 * @param rest - The subject and optional prose.
 * @returns The owner and state, or undefined for an unqualified or invalid subject.
 */
export function parsePartStateArg(
  rest: string,
): NonNullable<ParsedDoc["partStates"]>[number] | undefined {
  const { query: selector, description } = splitQuery(rest);
  try {
    const ast = parse(selector, {
      context: "selector",
      positions: true,
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "Selector" || ast.children.size < 2) return undefined;
    const nodes = ast.children.toArray();
    const state = nodes.at(-1);
    if (
      !state ||
      nodes.at(-2)?.type === "Combinator" ||
      !["PseudoClassSelector", "ClassSelector", "AttributeSelector"].includes(state.type)
    ) {
      return undefined;
    }
    if (!state.loc) throw new Error("State selector source positions are missing.");
    const owner = selector.slice(0, state.loc.start.offset).trimEnd();
    if (!owner) return undefined;
    return {
      owner,
      state: selector.slice(state.loc.start.offset),
      selector,
      ...(description ? { description } : {}),
    };
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/**
 * Parses a part-qualified class or attribute modifier subject.
 *
 * @param rest - The subject and optional prose.
 * @returns The owner and modifier selector, or undefined for an unqualified subject.
 */
export function parsePartModifierArg(
  rest: string,
): { owner: string; modifier: string; selector: string } | undefined {
  const parsed = parsePartStateArg(rest);
  if (!parsed || ![".", "["].some((prefix) => parsed.state.startsWith(prefix))) return undefined;
  return { owner: parsed.owner, modifier: parsed.state, selector: parsed.selector };
}

/** Stores part-qualified state descriptions separately from root state descriptions. */
export function applyStateDescription(doc: ParsedDoc, rest: string): void {
  const partState = parsePartStateArg(rest);
  if (partState) {
    (doc.partStates ??= []).push(partState);
  } else {
    const { query, description } = splitQuery(rest);
    doc.cssStates.set(query, description ?? "");
  }
}

/** Split a modifier tag argument into its selector, documented name, and optional description. */
export function splitModifierArg(
  rest: string,
  configuration?: CssDocConfiguration,
): {
  /** The selector portion of the modifier argument. */
  selector: string;
  /** Explicit alias or a name derived from the selector. */
  name: string;
  /** Description after the separator, when supplied. */
  description?: string;
} {
  const named = selectorDocumentationName(modifierHeader(rest, configuration).text, configuration);
  const { query: selector, description } = splitQuery(named.text);
  return {
    selector,
    name: named.name ?? deriveModifierKey(selector),
    description,
  };
}
