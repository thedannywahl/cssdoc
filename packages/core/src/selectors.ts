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

/** Selector-backed member kinds supported by CSS identity normalization. */
export type SelectorMemberKind = "modifier" | "part" | "wrapper" | "state" | "pseudo-element";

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
export function identifierKey(input: string, layer: boolean, empty: boolean): string[] | undefined {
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

/** Represents a valid, invalid, or unsupported normalized selector key. */
export type SelectorKey =
  | { status: "valid"; key: string }
  | { status: "invalid" }
  | { status: "unsupported" };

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

/** Parses and canonicalizes one selector-backed member subject. */
export function selectorKey(input: string, kind: SelectorMemberKind): SelectorKey {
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
