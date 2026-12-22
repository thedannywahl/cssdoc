import { generate, ident, parse, tokenTypes, tokenize, walk, type CssNode } from "css-tree";

import { cachedNormalization } from "./normalization-cache.ts";
import { onlyChild } from "./selector-children.ts";
import { selectorKey, type SelectorKey, type SelectorMemberKind } from "./selector-identity.ts";

export { asciiLower, selectorKey } from "./selector-identity.ts";
export type { SelectorKey, SelectorMemberKind } from "./selector-identity.ts";

/** Returns a target only when it already carries CSS selector punctuation. */
export function explicitModifierTarget(target: string | undefined): string | undefined {
  return target && [".", "[", "#", ":"].some((prefix) => target.startsWith(prefix))
    ? target
    : undefined;
}

/** Returns modifiers whose CSS selector has the supplied canonical identity. */
export function modifiersMatchingSelector<T extends { name: string; selector?: string }>(
  modifiers: Iterable<T>,
  key: string,
  selectorFor: (name: string) => string,
): T[] {
  return [...modifiers].filter((modifier) => {
    const candidate = selectorKey(modifier.selector ?? selectorFor(modifier.name), "modifier");
    return candidate.status === "valid" && candidate.key === key;
  });
}

/** Tokenizes a CSS identifier or dotted layer name into decoded segments. */
function identifierParts(input: string, layer: boolean): string[] | undefined {
  const parts: string[] = [];
  let expectingName = true;
  let invalid = false;
  tokenize(input, (type, start, end) => {
    if (type === tokenTypes.Comment || type === tokenTypes.WhiteSpace) return;
    if (expectingName && type === tokenTypes.Ident) {
      parts.push(ident.decode(input.slice(start, end)));
      expectingName = false;
    } else if (!expectingName && layer && type === tokenTypes.Delim && input[start] === ".") {
      expectingName = true;
    } else {
      invalid = true;
    }
  });
  return !invalid && !expectingName ? parts : undefined;
}

/** Checks that a parsed AST has the expected identifier or layer shape. */
function validIdentifierAst(ast: CssNode, layer: boolean): boolean {
  if (layer) {
    if (ast.type !== "AtrulePrelude") return false;
    const list = onlyChild(ast.children, "LayerList");
    return list !== undefined && list.children.size === 1;
  }
  return ast.type === "Value" && onlyChild(ast.children, "Identifier") !== undefined;
}

/** Parses and canonicalizes a member identifier for exact comparison. */
function parseIdentifierKey(input: string, layer: boolean, empty: boolean): string[] | undefined {
  if (empty) {
    let hasToken = false;
    tokenize(input, (type) => {
      if (type !== tokenTypes.Comment && type !== tokenTypes.WhiteSpace) hasToken = true;
    });
    if (!hasToken) return [];
  }
  try {
    const ast = parse(input, {
      context: layer ? "atrulePrelude" : "value",
      ...(layer ? { atrule: "layer" } : {}),
      onParseError(error) {
        throw error;
      },
    });
    if (!validIdentifierAst(ast, layer)) return undefined;
    return identifierParts(input, layer);
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/** Cached identifier identities, including invalid results. */
const identifierKeys = new Map<string, string[] | undefined>();

/** Parses and canonicalizes a member identifier for exact comparison. */
export function identifierKey(input: string, layer: boolean, empty: boolean): string[] | undefined {
  const result = cachedNormalization(
    identifierKeys,
    `${Number(layer)}${Number(empty)}\0${input}`,
    () => parseIdentifierKey(input, layer, empty),
  );
  return result === undefined ? undefined : [...result];
}

/** Canonicalizes one root or limit selector list from a scope prelude. */
function scopeComponent(
  list: Extract<CssNode, { type: "Scope" }>["root"],
): { status: "valid"; selectors: string[] | null } | { status: "invalid" | "unsupported" } {
  if (!list) return { status: "valid", selectors: null };
  if (list.type !== "SelectorList") return { status: "unsupported" };
  const selectors: string[] = [];
  for (const selector of list.children) {
    if (selector.type !== "Selector") return { status: "unsupported" };
    const key = selectorKey(generate(selector), "wrapper");
    if (key.status !== "valid") return key;
    selectors.push(key.key);
  }
  return { status: "valid", selectors };
}

/** Parses a scope prelude and builds its canonical root/limit key. */
function parseScopeKey(input: string): SelectorKey {
  try {
    const ast = parse(input, {
      context: "atrulePrelude",
      atrule: "scope",
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "AtrulePrelude" || ast.children.size !== 1) return { status: "invalid" };
    const scope = ast.children.first;
    if (scope?.type !== "Scope") return { status: "unsupported" };
    const components: Array<string[] | null> = [];
    for (const list of [scope.root, scope.limit]) {
      const component = scopeComponent(list);
      if (component.status !== "valid") return { status: component.status };
      components.push(component.selectors);
    }
    return { status: "valid", key: JSON.stringify(components) };
  } catch (error) {
    if (error instanceof SyntaxError) return { status: "invalid" };
    throw error;
  }
}

/** Cached scope identities. */
const scopeKeys = new Map<string, SelectorKey>();

/** Parses a scope prelude and builds its canonical root/limit key. */
export function scopeKey(input: string): SelectorKey {
  return { ...cachedNormalization(scopeKeys, input, () => parseScopeKey(input)) };
}

/** Result of matching an authored subject against a record's CSS selectors. */
export type SelectorSubjectMatch = "found" | "missing" | "unavailable";

/** Matches subjects against a fixed set of CSS selectors. */
export type SelectorSubjectMatcher = (
  subject: string,
  kind: SelectorMemberKind,
) => SelectorSubjectMatch;

/** Indexes selector windows once per member kind and subject width. */
export function createSelectorSubjectMatcher(selectors: readonly string[]): SelectorSubjectMatcher {
  let parsed: ReturnType<typeof parseSelectorLists> | undefined;
  const indexes = new Map<string, { keys: Set<string>; unavailable: boolean }>();
  return (subject, kind) => {
    const key = selectorKey(subject, kind);
    if (key.status !== "valid") return "unavailable";
    const ast = parse(key.key, { context: "selector" });
    if (ast.type !== "Selector") return "unavailable";
    const width = ast.children.size;
    const indexKey = `${kind}:${width}`;
    let index = indexes.get(indexKey);
    if (!index) {
      parsed ??= parseSelectorLists(selectors);
      index = indexSelectorWindows(parsed.selectors, kind, width, parsed.unavailable);
      indexes.set(indexKey, index);
    }
    return index.keys.has(key.key) ? "found" : index.unavailable ? "unavailable" : "missing";
  };
}

/** Parses the source selectors once for an indexed matcher. */
function parseSelectorLists(selectors: readonly string[]): {
  selectors: Array<Extract<CssNode, { type: "Selector" }>>;
  unavailable: boolean;
} {
  const parsed: Array<Extract<CssNode, { type: "Selector" }>> = [];
  let unavailable = false;
  for (const selector of selectors) {
    try {
      const ast = parse(selector, {
        context: "selectorList",
        onParseError(error) {
          throw error;
        },
      });
      walk(ast, (node) => {
        if (node.type === "PseudoClassSelector" && node.name.toLowerCase() === "not") {
          return walk.skip;
        }
        if (node.type === "Selector") parsed.push(node);
        return undefined;
      });
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      unavailable = true;
    }
  }
  return { selectors: parsed, unavailable };
}

/** Normalizes one window of selector nodes. */
function selectorWindow(
  nodes: readonly CssNode[],
  start: number,
  kind: SelectorMemberKind,
  width: number,
): SelectorKey {
  const candidate = nodes
    .slice(start, start + width)
    .map((node) => generate(node))
    .join("");
  return selectorKey(candidate, kind);
}

/** Builds all normalized windows for one kind and width. */
function indexSelectorWindows(
  selectors: ReadonlyArray<Extract<CssNode, { type: "Selector" }>>,
  kind: SelectorMemberKind,
  width: number,
  initiallyUnavailable: boolean,
): { keys: Set<string>; unavailable: boolean } {
  const keys = new Set<string>();
  let unavailable = initiallyUnavailable;
  for (const selector of selectors) {
    const nodes = selector.children.toArray();
    for (let start = 0; start + width <= nodes.length; start++) {
      const key = selectorWindow(nodes, start, kind, width);
      if (key.status === "valid") keys.add(key.key);
      if (key.status === "unsupported") unavailable = true;
    }
  }
  return { keys, unavailable };
}

/** Compares consecutive selector nodes with an authored normalized subject. */
function selectorContainsKey(
  selector: Extract<CssNode, { type: "Selector" }>,
  subject: string,
  kind: SelectorMemberKind,
  width: number,
): SelectorSubjectMatch {
  const nodes = selector.children.toArray();
  let unavailable = false;
  for (let start = 0; start + width <= nodes.length; start++) {
    const key = selectorWindow(nodes, start, kind, width);
    if (key.status === "valid" && key.key === subject) return "found";
    if (key.status === "unsupported") unavailable = true;
  }
  return unavailable ? "unavailable" : "missing";
}

/** Matches one CSS selector list, including selectors nested in functions. */
function matchSelectorList(
  selector: string,
  key: string,
  kind: SelectorMemberKind,
  width: number,
): SelectorSubjectMatch {
  const parsed = parse(selector, {
    context: "selectorList",
    onParseError(error) {
      throw error;
    },
  });
  const state: { result: SelectorSubjectMatch } = { result: "missing" };
  walk(parsed, (node) => {
    if (node.type === "PseudoClassSelector" && node.name.toLowerCase() === "not") return walk.skip;
    if (state.result === "found" || node.type !== "Selector") return undefined;
    const match = selectorContainsKey(node, key, kind, width);
    if (match === "found" || (match === "unavailable" && state.result === "missing")) {
      state.result = match;
    }
    return undefined;
  });
  return state.result;
}

/** Keeps invalid source selectors distinct from confirmed misses. */
function safeMatchSelectorList(
  selector: string,
  key: string,
  kind: SelectorMemberKind,
  width: number,
): SelectorSubjectMatch {
  try {
    return matchSelectorList(selector, key, kind, width);
  } catch (error) {
    if (error instanceof SyntaxError) return "unavailable";
    throw error;
  }
}

/**
 * Check whether CSS selector ASTs contain a normalized selector subject.
 *
 * @param subject - One authored selector subject.
 * @param selectors - Rule selectors belonging to the record.
 * @param kind - The type of surface being matched.
 * @returns A match, a confirmed absence, or unavailable for unsupported syntax.
 */
export function matchSelectorSubject(
  subject: string,
  selectors: readonly string[],
  kind: SelectorMemberKind,
): SelectorSubjectMatch {
  const subjectKey = selectorKey(subject, kind);
  if (subjectKey.status !== "valid") return "unavailable";
  const ast = parse(subjectKey.key, { context: "selector" });
  if (ast.type !== "Selector") return "unavailable";
  let result: SelectorSubjectMatch = "missing";
  for (const selector of selectors) {
    const match = safeMatchSelectorList(selector, subjectKey.key, kind, ast.children.size);
    if (match === "found") return match;
    if (match === "unavailable") result = match;
  }
  return result;
}
