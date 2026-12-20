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

import { cachedNormalization } from "./normalization-cache.ts";
import { asciiLower, selectorKey, type SelectorKey } from "./selector-normalization.ts";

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
  const selector = selectorKey(generate(node.value), "wrapper");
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
  if (node.type === "FeatureFunction") return normalizeSupportsFeatureNode(node, state);
  if (node.type === "GeneralEnclosed") return normalizeGeneralEnclosed(node, state);
  normalizeSupportsNamedNode(node, state);
  return undefined;
}

/** Normalizes supports AST node types that do not require walk skipping. */
function normalizeSupportsNamedNode(node: CssNode, state: SupportsNormalization): void {
  if (node.type === "Condition") normalizeSupportsCondition(node, state);
  else if (node.type === "Declaration") normalizeSupportsDeclaration(node, state);
  else if (node.type === "Identifier") normalizeSupportsIdentifier(node, state);
  else if (node.type === "String") state.valueStrings.push(node);
  else normalizeSupportsNumericOrUnknown(node, state);
}

/** Normalizes numeric units or marks unknown supports node types. */
function normalizeSupportsNumericOrUnknown(node: CssNode, state: SupportsNormalization): void {
  if (node.type === "Dimension" || node.type === "Number" || node.type === "Percentage") {
    normalizeNumericValue(node, state, (unit) => ident.encode(asciiLower(ident.decode(unit))));
  } else if (
    node.type !== "AtrulePrelude" &&
    node.type !== "SupportsDeclaration" &&
    node.type !== "Value" &&
    node.type !== "Operator"
  ) {
    state.unsupported = true;
  }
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
function parseSupportsKey(input: string): SupportsKey {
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

/** Cached supports identities. */
const supportsKeys = new Map<string, SupportsKey>();

/** Parses and normalizes a supports prelude for comparison. */
export function supportsKey(input: string): SupportsKey {
  return { ...cachedNormalization(supportsKeys, input, () => parseSupportsKey(input)) };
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

/** Handles query AST node types that do not require walk skipping. */
function normalizeQueryStandardNode(node: CssNode, state: QueryNormalization): void {
  if (node.type === "MediaQuery") normalizeMediaQuery(node, state);
  else if (node.type === "Feature") node.name = queryKeyword(node.name, state);
  else if (node.type === "Identifier") normalizeQueryIdentifier(node, state);
  else if (node.type === "Dimension" || node.type === "Number") {
    normalizeNumericValue(node, state, (unit) => queryKeyword(unit, state));
  } else if (node.type === "Condition") normalizeQueryCondition(node, state);
  else if (
    node.type !== "AtrulePrelude" &&
    node.type !== "MediaQueryList" &&
    node.type !== "FeatureRange" &&
    node.type !== "Ratio"
  ) {
    state.unsupported = true;
  }
}

/** Normalizes one media or container query AST node. */
function normalizeQueryNode(
  node: CssNode,
  state: QueryNormalization,
): typeof walk.skip | undefined {
  if (node.type === "GeneralEnclosed") return normalizeGeneralEnclosed(node, state);
  if (node.type === "FeatureFunction") {
    normalizeQueryFeature(node, state);
    return walk.skip;
  }
  normalizeQueryStandardNode(node, state);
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
function parseQueryKey(input: string, kind: "media" | "container"): QueryKey {
  const parsed = parseQueryPrelude(input, kind);
  if (parsed.status !== "valid") return parsed;
  return normalizeQueryKey(parsed.ast, kind, parsed.containerName);
}

/** Cached media and container identities. */
const queryKeys = new Map<string, QueryKey>();

/** Parses and normalizes a media or container prelude for comparison. */
export function queryKey(input: string, kind: "media" | "container"): QueryKey {
  return {
    ...cachedNormalization(queryKeys, `${kind}\0${input}`, () => parseQueryKey(input, kind)),
  };
}

/** Whether different canonical preludes may still refer to the same CSS condition. */
export function indeterminatePreludeKeys(
  candidate: Extract<SelectorKey | QueryKey | SupportsKey, { status: "valid" }>,
  subject: Extract<SelectorKey | QueryKey | SupportsKey, { status: "valid" }>,
  kind: "media" | "container" | "supports" | undefined,
): boolean {
  if ("caseFoldedKey" in candidate && "caseFoldedKey" in subject) {
    return candidate.caseFoldedKey === subject.caseFoldedKey;
  }
  if ("numericKey" in candidate && "numericKey" in subject) {
    return (
      candidate.numericKey === subject.numericKey ||
      (kind === "container" && (candidate.opaque || subject.opaque))
    );
  }
  return false;
}
