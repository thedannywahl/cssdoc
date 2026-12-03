import {
  generate,
  ident,
  parse,
  tokenTypes,
  tokenize,
  walk,
  type CssNode,
  type Identifier,
} from "css-tree";

import { cachedNormalization } from "./normalization-cache.ts";

/** Selector-backed member kinds supported by CSS identity normalization. */
export type SelectorMemberKind = "modifier" | "part" | "wrapper" | "state" | "pseudo-element";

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
    if (ast.type !== "AtrulePrelude" || ast.children.size !== 1) return false;
    const list = ast.children.first;
    return list?.type === "LayerList" && list.children.size === 1;
  }
  return (
    ast.type === "Value" && ast.children.size === 1 && ast.children.first?.type === "Identifier"
  );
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

/** Represents a valid, invalid, or unsupported normalized selector key. */
export type SelectorKey =
  | { status: "valid"; key: string }
  | { status: "invalid" }
  | { status: "unsupported" };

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
  const value = identifierKey(raw.value, false, false);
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
  switch (node.type) {
    case "ClassSelector":
    case "IdSelector":
    case "PseudoClassSelector":
    case "PseudoElementSelector":
      normalizeSelectorName(node);
      return;
    case "Identifier":
      normalizeSelectorIdentifier(node, state);
      return;
    case "TypeSelector":
      if (node.name.includes("\\") || node.name.includes("|")) state.unsupported = true;
      return;
    case "AttributeSelector":
      normalizeSelectorAttribute(node);
      return;
    case "Raw":
      if (!state.normalizedRaw.has(node)) state.unsupported = true;
      break;
    default:
      break;
  }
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
    const ast = parse(input, {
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
  return { ...cachedNormalization(selectorKeys, cacheKey, () => parseSelectorKey(input, kind)) };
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
