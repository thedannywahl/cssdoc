import {
  generate,
  ident,
  parse,
  tokenTypes,
  tokenize,
  walk,
  type Condition,
  type CssNode,
  type Identifier,
  type StringNode,
} from "css-tree";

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

/** Canonicalizes one root or limit selector list from a scope prelude. */
function scopeComponent(
  list: Extract<CssNode, { type: "Scope" }>["root"],
): { status: "valid"; selectors: string[] | null } | { status: "invalid" | "unsupported" } {
  if (!list) return { status: "valid", selectors: null };
  if (list.type !== "SelectorList") return { status: "unsupported" };
  const selectors: string[] = [];
  for (const selector of list.children) {
    if (selector.type !== "Selector") return { status: "unsupported" };
    const key = selectorKey(generate(selector), "part");
    if (key.status !== "valid") return key;
    selectors.push(key.key);
  }
  return { status: "valid", selectors };
}

/** Parses a scope prelude and builds its canonical root/limit key. */
export function scopeKey(input: string): SelectorKey {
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
/** Maximum number of cached identities. */
const SELECTOR_CACHE_LIMIT = 512;
/** Avoid retaining unusually large authored selectors. */
const MAX_CACHED_SELECTOR_LENGTH = 2048;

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
  if (input.length > MAX_CACHED_SELECTOR_LENGTH) return parseSelectorKey(input, kind);
  const cacheKey = `${kind}\0${input}`;
  let result = selectorKeys.get(cacheKey);
  if (result === undefined) {
    result = parseSelectorKey(input, kind);
    if (selectorKeys.size >= SELECTOR_CACHE_LIMIT) {
      const oldest = selectorKeys.keys().next().value;
      if (oldest !== undefined) selectorKeys.delete(oldest);
    }
    selectorKeys.set(cacheKey, result);
  }
  return { ...result };
}

/** Result of matching an authored subject against a record's CSS selectors. */
export type SelectorSubjectMatch = "found" | "missing" | "unavailable";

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
    const candidate = nodes
      .slice(start, start + width)
      .map((node) => generate(node))
      .join("");
    const key = selectorKey(candidate, kind);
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
    if (state.result === "found" || node.type !== "Selector") return;
    const match = selectorContainsKey(node, key, kind, width);
    if (match === "found" || (match === "unavailable" && state.result === "missing")) {
      state.result = match;
    }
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

/** Converts a CSS numeric token to a precision-preserving canonical form. */
function canonicalCssNumber(text: string): string | undefined {
  const negative = text.startsWith("-");
  const unsigned = text.startsWith("-") || text.startsWith("+") ? text.slice(1) : text;
  const exponentAt = unsigned.toLowerCase().indexOf("e");
  const mantissa = exponentAt === -1 ? unsigned : unsigned.slice(0, exponentAt);
  const rawExponent = exponentAt === -1 ? "0" : unsigned.slice(exponentAt + 1);
  if (rawExponent.length > 1000) return undefined;
  const dot = mantissa.indexOf(".");
  const fractionLength = dot === -1 ? 0 : mantissa.length - dot - 1;
  const digits = dot === -1 ? mantissa : mantissa.slice(0, dot) + mantissa.slice(dot + 1);
  const start = firstNonZeroDigit(digits);
  if (start === digits.length) return "0";
  const end = lastNonZeroDigitEnd(digits);
  const exponent = BigInt(rawExponent) - BigInt(fractionLength) + BigInt(digits.length - end);
  return `${negative ? "-" : ""}${digits.slice(start, end)}e${exponent}`;
}

/** Finds the first significant digit in a decimal digit sequence. */
function firstNonZeroDigit(digits: string): number {
  let start = 0;
  while (start < digits.length && digits[start] === "0") start++;
  return start;
}

/** Finds the end of significant digits before trailing zeroes. */
function lastNonZeroDigitEnd(digits: string): number {
  let end = digits.length;
  while (digits[end - 1] === "0") end--;
  return end;
}

/** Distinguishes integer tokens from decimal or exponent numbers. */
function numberTokenType(text: string): "integer" | "number" {
  return text.includes(".") || text.toLowerCase().includes("e") ? "number" : "integer";
}

/** Validates the grammar of a parsed media or supports condition. */
function validQueryCondition(condition: Condition): boolean {
  const children = condition.children.toArray();
  const operator = (index: number): string | undefined => {
    const node = children[index];
    return node?.type === "Identifier" ? asciiLower(ident.decode(node.name)) : undefined;
  };
  if (operator(0) === "not") return children.length === 2 && operator(1) === undefined;
  if (children.length === 0 || children.length % 2 === 0) return false;
  return validQueryOperands(children, operator) && validQueryConnectors(children, operator);
}

/** Checks that condition operand positions are not logical operators. */
function validQueryOperands(
  children: readonly CssNode[],
  operator: (index: number) => string | undefined,
): boolean {
  for (let i = 0; i < children.length; i += 2) {
    if (operator(i) !== undefined) return false;
  }
  return true;
}

/** Checks that logical connectors use one consistent operator. */
function validQueryConnectors(
  children: readonly CssNode[],
  operator: (index: number) => string | undefined,
): boolean {
  let connector: string | undefined;
  for (let i = 1; i < children.length; i += 2) {
    const value = operator(i);
    if (value !== "and" && value !== "or") return false;
    if (connector !== undefined && connector !== value) return false;
    connector = value;
  }
  return true;
}

/** Classifies a condition as valid, invalid, or unsupported. */
function classifyQueryCondition(
  condition: Condition,
  nestedConditions: Set<Condition>,
): "valid" | "invalid" | "unsupported" {
  for (const child of condition.children) {
    if (child.type === "Condition") nestedConditions.add(child);
  }
  if (validQueryCondition(condition)) return "valid";
  if (nestedConditions.has(condition) && condition.children.first?.type === "Identifier") {
    return "unsupported";
  }
  return "invalid";
}

/** Detects nested functions or parentheses in a query prelude. */
function hasNestedQuery(input: string): boolean {
  let depth = 0;
  let nested = false;
  tokenize(input, (type) => {
    if (type === tokenTypes.LeftParenthesis || type === tokenTypes.Function) {
      depth++;
      if (depth > 1) nested = true;
    } else if (type === tokenTypes.RightParenthesis) {
      depth--;
    }
  });
  return nested;
}

/** Detects syntax that may be an unsupported general-enclosed query. */
function mayBeGeneralEnclosed(input: string): boolean {
  let afterOpening = false;
  let possible = false;
  tokenize(input, (type) => {
    if (type === tokenTypes.Comment || type === tokenTypes.WhiteSpace) return;
    if (type === tokenTypes.Function || (afterOpening && type === tokenTypes.Ident)) {
      possible = true;
    }
    afterOpening = type === tokenTypes.LeftParenthesis;
  });
  return possible;
}

/** Represents normalized supports syntax and its case-folded form. */
export type SupportsKey =
  | { status: "valid"; key: string; caseFoldedKey: string }
  | { status: "invalid" }
  | { status: "unsupported" };

/** Represents a successfully parsed supports prelude or its failure state. */
type ParsedSupportsPrelude =
  | { status: "valid"; ast: Extract<CssNode, { type: "AtrulePrelude" }> }
  | { status: "invalid" | "unsupported" };

/** Tracks validity and case-sensitive values while normalizing supports syntax. */
interface SupportsNormalization {
  invalid: boolean;
  unsupported: boolean;
  valueIdentifiers: Identifier[];
  valueStrings: StringNode[];
  numberTypes: string[];
  operators: Set<Identifier>;
  nestedConditions: Set<Condition>;
}

/** Canonicalizes a supported selector() feature expression. */
function normalizeSupportsFeature(node: Extract<CssNode, { type: "FeatureFunction" }>): boolean {
  if (asciiLower(ident.decode(node.feature)) !== "selector" || node.value.type !== "Selector") {
    return false;
  }
  const selector = selectorKey(generate(node.value), "part");
  if (selector.status !== "valid") return false;
  const normalized = parse(selector.key, { context: "selector" });
  if (normalized.type !== "Selector") return false;
  node.feature = "selector";
  node.value = normalized;
  return true;
}

/** Validates a supports condition and tracks its operator identifiers. */
function normalizeSupportsCondition(node: Condition, state: SupportsNormalization): void {
  normalizeQueryCondition(node, state);
  for (const child of node.children) {
    if (child.type === "Identifier") state.operators.add(child);
  }
}

/** Classifies general-enclosed syntax as invalid or unsupported. */
function normalizeGeneralEnclosed(
  node: Extract<CssNode, { type: "GeneralEnclosed" }>,
  state: { invalid: boolean; unsupported: boolean },
): typeof walk.skip {
  if (mayBeGeneralEnclosed(generate(node))) state.unsupported = true;
  else state.invalid = true;
  return walk.skip;
}

/** Normalizes a supports declaration and rejects unsupported custom properties. */
function normalizeSupportsDeclaration(
  node: Extract<CssNode, { type: "Declaration" }>,
  state: SupportsNormalization,
): void {
  const property = ident.decode(node.property);
  if (property.startsWith("--")) state.unsupported = true;
  node.property = ident.encode(asciiLower(property));
}

/** Normalizes an identifier according to operator or value semantics. */
function normalizeSupportsIdentifier(node: Identifier, state: SupportsNormalization): void {
  node.name = ident.encode(ident.decode(node.name));
  if (state.operators.has(node)) node.name = ident.encode(asciiLower(ident.decode(node.name)));
  else state.valueIdentifiers.push(node);
}

/** Normalizes a feature-function node and skips its children. */
function normalizeSupportsFeatureNode(
  node: Extract<CssNode, { type: "FeatureFunction" }>,
  state: SupportsNormalization,
): typeof walk.skip {
  if (!normalizeSupportsFeature(node)) state.unsupported = true;
  return walk.skip;
}

/** Normalizes one supports AST node and records unsupported forms. */
function normalizeSupportsNode(
  node: CssNode,
  state: SupportsNormalization,
): typeof walk.skip | undefined {
  switch (node.type) {
    case "Condition":
      normalizeSupportsCondition(node, state);
      break;
    case "FeatureFunction":
      return normalizeSupportsFeatureNode(node, state);
    case "GeneralEnclosed":
      return normalizeGeneralEnclosed(node, state);
    case "Declaration":
      normalizeSupportsDeclaration(node, state);
      break;
    case "Identifier":
      normalizeSupportsIdentifier(node, state);
      break;
    case "String":
      state.valueStrings.push(node);
      break;
    case "Dimension":
    case "Number":
    case "Percentage":
      normalizeNumericValue(node, state, (unit) => ident.encode(asciiLower(ident.decode(unit))));
      break;
    case "AtrulePrelude":
    case "SupportsDeclaration":
    case "Value":
    case "Operator":
      break;
    default:
      state.unsupported = true;
  }
  return undefined;
}

/** Canonicalizes a CSS number and records its token type. */
function normalizeNumericValue(
  node: Extract<CssNode, { type: "Dimension" | "Number" | "Percentage" }>,
  state: { unsupported: boolean; numberTypes: string[] },
  normalizeUnit: (unit: string) => string,
): void {
  if (node.type === "Dimension") node.unit = normalizeUnit(node.unit);
  if (node.type === "Number") state.numberTypes.push(numberTokenType(node.value));
  const value = canonicalCssNumber(node.value);
  if (value === undefined) state.unsupported = true;
  else node.value = value;
}

/** Parses and classifies one supports condition prelude. */
function parseSupportsPrelude(input: string): ParsedSupportsPrelude {
  try {
    // Nested conditions use css-tree's recovery path; validate the resulting nodes below.
    const ast = parse(input, {
      context: "atrulePrelude",
      atrule: "supports",
    });
    if (ast.type !== "AtrulePrelude" || ast.children.size !== 1) return { status: "invalid" };
    const condition = ast.children.first;
    if (condition?.type !== "Condition") return { status: "unsupported" };
    return { status: "valid", ast };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        status: hasNestedQuery(input) || mayBeGeneralEnclosed(input) ? "unsupported" : "invalid",
      };
    }
    throw error;
  }
}

/** Builds a canonical key for a parsed supports prelude. */
function normalizeSupportsKey(ast: CssNode, state: SupportsNormalization): SupportsKey {
  walk(ast, (node) => normalizeSupportsNode(node, state));
  if (state.invalid) return { status: "invalid" };
  if (state.unsupported) return { status: "unsupported" };
  const key = JSON.stringify([generate(ast), state.numberTypes]);
  for (const node of state.valueIdentifiers) {
    node.name = ident.encode(asciiLower(ident.decode(node.name)));
  }
  for (const node of state.valueStrings) node.value = asciiLower(node.value);
  return { status: "valid", key, caseFoldedKey: generate(ast) };
}

/** Parses and normalizes a supports prelude for comparison. */
export function supportsKey(input: string): SupportsKey {
  const parsed = parseSupportsPrelude(input);
  if (parsed.status !== "valid") return parsed;
  const state: SupportsNormalization = {
    invalid: false,
    unsupported: false,
    valueIdentifiers: [],
    valueStrings: [],
    numberTypes: [],
    operators: new Set(),
    nestedConditions: new Set(),
  };
  return normalizeSupportsKey(parsed.ast, state);
}

/** Represents a normalized query key and whether it contains opaque syntax. */
export type QueryKey =
  | { status: "valid"; key: string; numericKey: string; opaque: boolean }
  | { status: "invalid" }
  | { status: "unsupported" };

/** Represents a valid media/container prelude and optional container name. */
type QueryPrelude =
  | { status: "valid"; containerName?: object }
  | { status: "invalid" | "unsupported" };

/** Lists identifiers that cannot name a CSS container. */
const RESERVED_CONTAINER_NAMES = new Set([
  "none",
  "and",
  "or",
  "not",
  "default",
  "initial",
  "inherit",
  "unset",
  "revert",
  "revert-layer",
]);

/** Validates the media-query-list shape of a parsed prelude. */
function mediaQueryPrelude(ast: Extract<CssNode, { type: "AtrulePrelude" }>): QueryPrelude {
  if (ast.children.size !== 1) return { status: "invalid" };
  const list = ast.children.first;
  return list?.type === "MediaQueryList" && list.children.size > 0
    ? { status: "valid" }
    : { status: "invalid" };
}

/** Checks whether a name is reserved in container query syntax. */
function reservedContainerName(name: string): boolean {
  return RESERVED_CONTAINER_NAMES.has(name);
}

/** Validates a container query prelude and extracts its name. */
function containerQueryPrelude(ast: Extract<CssNode, { type: "AtrulePrelude" }>): QueryPrelude {
  const children = ast.children.toArray();
  let containerName: object | undefined;
  if (children.length === 2 && children[0].type === "Identifier") {
    containerName = children[0];
    const name = asciiLower(ident.decode(children[0].name));
    if (reservedContainerName(name)) return { status: "invalid" };
  } else if (children.length !== 1) return { status: "invalid" };
  if (children.at(-1)?.type !== "Condition") return { status: "unsupported" };
  return { status: "valid", containerName };
}

/** Dispatches prelude validation to the media or container parser. */
function queryPrelude(
  ast: Extract<CssNode, { type: "AtrulePrelude" }>,
  kind: "media" | "container",
): QueryPrelude {
  return kind === "media" ? mediaQueryPrelude(ast) : containerQueryPrelude(ast);
}

/** Tracks state needed to normalize media and container query ASTs. */
interface QueryNormalization {
  kind: "media" | "container";
  containerName?: object;
  unsupported: boolean;
  invalid: boolean;
  opaque: boolean;
  numberTypes: string[];
  nestedConditions: Set<Condition>;
}

/** Normalizes a query keyword and flags unsupported custom identifiers. */
function queryKeyword(name: string, state: QueryNormalization): string {
  const decoded = ident.decode(name);
  if (decoded.startsWith("--")) state.unsupported = true;
  return ident.encode(asciiLower(decoded));
}

/** Normalizes the supported style() feature in container queries. */
function normalizeQueryFeature(
  node: Extract<CssNode, { type: "FeatureFunction" }>,
  state: QueryNormalization,
): void {
  if (
    state.kind !== "container" ||
    asciiLower(ident.decode(node.feature)) !== "style" ||
    node.value.type !== "Declaration"
  ) {
    state.unsupported = true;
    return;
  }
  node.feature = "style";
  const property = ident.decode(node.value.property);
  node.value.property = ident.encode(property.startsWith("--") ? property : asciiLower(property));
  state.opaque = true;
}

/** Canonicalizes media type and modifier names in a media query. */
function normalizeMediaQuery(
  node: Extract<CssNode, { type: "MediaQuery" }>,
  state: QueryNormalization,
): void {
  if (
    node.mediaType &&
    node.condition?.type === "Condition" &&
    node.condition.children.some(
      (child) => child.type === "Identifier" && asciiLower(ident.decode(child.name)) === "or",
    )
  ) {
    state.invalid = true;
  }
  if (node.mediaType) node.mediaType = queryKeyword(node.mediaType, state);
  if (node.modifier) node.modifier = asciiLower(node.modifier);
}

/** Normalizes query identifiers while preserving container-name case. */
function normalizeQueryIdentifier(node: Identifier, state: QueryNormalization): void {
  node.name =
    node === state.containerName
      ? ident.encode(ident.decode(node.name))
      : queryKeyword(node.name, state);
}

/** Validates a query condition and updates normalization state. */
function normalizeQueryCondition(
  node: Condition,
  state: Pick<QueryNormalization, "invalid" | "unsupported" | "nestedConditions">,
): void {
  const status = classifyQueryCondition(node, state.nestedConditions);
  if (status === "invalid") state.invalid = true;
  else if (status === "unsupported") state.unsupported = true;
}

/** Normalizes one media or container query AST node. */
function normalizeQueryNode(
  node: CssNode,
  state: QueryNormalization,
): typeof walk.skip | undefined {
  switch (node.type) {
    case "GeneralEnclosed":
      return normalizeGeneralEnclosed(node, state);
    case "FeatureFunction":
      normalizeQueryFeature(node, state);
      return walk.skip;
    case "MediaQuery":
      normalizeMediaQuery(node, state);
      break;
    case "Feature":
      node.name = queryKeyword(node.name, state);
      break;
    case "Identifier":
      normalizeQueryIdentifier(node, state);
      break;
    case "Dimension":
    case "Number":
      normalizeNumericValue(node, state, (unit) => queryKeyword(unit, state));
      break;
    case "Condition":
      normalizeQueryCondition(node, state);
      break;
    case "AtrulePrelude":
    case "MediaQueryList":
    case "FeatureRange":
    case "Ratio":
      break;
    default:
      state.unsupported = true;
  }
  return undefined;
}

/** Represents a parsed query and its optional container-name node. */
type ParsedQueryPrelude =
  | {
      status: "valid";
      ast: Extract<CssNode, { type: "AtrulePrelude" }>;
      containerName?: object;
    }
  | { status: "invalid" | "unsupported" };

/** Parses and validates a media or container query prelude. */
function parseQueryPrelude(input: string, kind: "media" | "container"): ParsedQueryPrelude {
  try {
    // Nested conditions use css-tree's recovery path; validate the resulting nodes below.
    const ast = parse(input, {
      context: "atrulePrelude",
      atrule: kind,
    });
    if (ast.type !== "AtrulePrelude") return { status: "invalid" };
    const prelude = queryPrelude(ast, kind);
    if (prelude.status !== "valid") return { status: prelude.status };
    return { status: "valid", ast, containerName: prelude.containerName };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        status: hasNestedQuery(input) || mayBeGeneralEnclosed(input) ? "unsupported" : "invalid",
      };
    }
    throw error;
  }
}

/** Builds canonical and numeric comparison keys for a query AST. */
function normalizeQueryKey(
  ast: Extract<CssNode, { type: "AtrulePrelude" }>,
  kind: "media" | "container",
  containerName: object | undefined,
): QueryKey {
  const state: QueryNormalization = {
    kind,
    containerName,
    unsupported: false,
    invalid: false,
    opaque: false,
    numberTypes: [],
    nestedConditions: new Set(),
  };
  walk(ast, (node) => normalizeQueryNode(node, state));
  if (state.invalid) return { status: "invalid" };
  if (state.unsupported) return { status: "unsupported" };
  const numericKey = generate(ast);
  return {
    status: "valid",
    key: JSON.stringify([numericKey, state.numberTypes]),
    numericKey,
    opaque: state.opaque,
  };
}

/** Parses and normalizes a media or container prelude for comparison. */
export function queryKey(input: string, kind: "media" | "container"): QueryKey {
  const parsed = parseQueryPrelude(input, kind);
  if (parsed.status !== "valid") return parsed;
  return normalizeQueryKey(parsed.ast, kind, parsed.containerName);
}
