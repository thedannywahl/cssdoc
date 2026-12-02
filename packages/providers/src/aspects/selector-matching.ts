import { normalizeSelectorMemberSubject } from "@cssdoc/index";
import {
  ALPHANUMERIC_EXTENDED,
  ASTERISK_CHAR,
  CARET_CHAR,
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  DOLLAR_CHAR,
  DOT,
  DOT_CHAR,
} from "@cssdoc/regex";
import { generate, parse, walk } from "css-tree";

/** Removes one leading class-selector dot. */
export const stripDot = (name: string): string =>
  name.startsWith(DOT_CHAR) ? name.slice(1) : name;

/** A `*`-glob name (e.g. `-icon-*`) as a regex source over one class token (`*` → any `[\w-]` run). */
const globSource = (name: string): string =>
  name
    .split(ASTERISK_CHAR)
    .map((part) => RegExp.escape(part))
    .join(`${ALPHANUMERIC_EXTENDED.source}*`);
/** `class` attribute selectors, capturing the operator (`~`/`^`/`$`/`*`/`|`/none) and the value. */
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches class attribute selectors and their operator/value captures. */
const CLASS_ATTR = new RegExp(
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  "gu",
) as typeof CSS_CLASS_ATTRIBUTE_SELECTOR;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches an authored part or modifier subject against a record's selectors. */
export const matchesSelectorDefinition = (selectorText: string, selector: string): boolean => {
  if (selector.startsWith(DOT_CHAR)) {
    const name = stripDot(selector); // e.g. `-icon-*` or `-foo`
    return (
      classSelectorDefines(selectorText, name) ||
      classAttributeDefines(selectorText, name) ||
      canonicalSelectorDefines(selectorText, selector)
    );
  }
  return canonicalSelectorDefines(selectorText, selector) || selectorText.includes(selector);
};

/** Selector node kinds that can be compared as authored `@part` subjects. */
const CANONICAL_PART_SELECTOR_TYPES = new Set([
  "AttributeSelector",
  "ClassSelector",
  "IdSelector",
  "PseudoClassSelector",
]);

/** Matches simple selector subjects by CSS identity, independent of escaping or formatting. */
function canonicalSelectorDefines(selectorText: string, subject: string): boolean {
  try {
    const subjectAst = parse(subject, { context: "selector" });
    const subjectNode = subjectAst.type === "Selector" ? subjectAst.children.first : undefined;
    const subjectType = subjectNode?.type;
    if (
      subjectAst.type !== "Selector" ||
      subjectAst.children.size !== 1 ||
      !CANONICAL_PART_SELECTOR_TYPES.has(subjectType ?? "")
    ) {
      return false;
    }
    const subjectKey = normalizeSelectorMemberSubject(subject, "part");
    if (subjectKey.status !== "valid") return false;

    const selectorAst = parse(selectorText, { context: "selectorList" });
    let found = false;
    walk(selectorAst, (node) => {
      if (node.type !== subjectType) return;
      const candidateKey = normalizeSelectorMemberSubject(generate(node), "part");
      if (candidateKey.status === "valid" && candidateKey.key === subjectKey.key) found = true;
    });
    return found;
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

/** Checks whether a selector defines a literal or globbed class token. */
function classSelectorDefines(selectorText: string, name: string): boolean {
  const CLASS: RegExp = new RegExp(
    `${DOT.source}${globSource(name)}(?!${ALPHANUMERIC_EXTENDED.source})`,
    "u",
  );
  return CLASS.exec(selectorText) !== null;
}

/** Checks class attribute selectors for a matching class name. */
function classAttributeDefines(selectorText: string, name: string): boolean {
  const wild = name.includes(ASTERISK_CHAR);
  const prefix = name.split(ASTERISK_CHAR)[0];
  const glob: RegExp = new RegExp(`^${globSource(name)}$`, "u");
  for (const match of selectorText.matchAll(CLASS_ATTR)) {
    if (classAttributeMatches(match, name, prefix, wild, glob)) return true;
  }
  return false;
}

/** Evaluates a parsed class attribute selector against a class name. */
function classAttributeMatches(
  match: RegExpMatchArray,
  name: string,
  prefix: string,
  wild: boolean,
  glob: RegExp,
): boolean {
  const operator = match[1];
  const value = match[2] ?? match[3] ?? match[4] ?? "";
  if (!value || operator === CARET_CHAR) return false;
  return classAttributeOperatorMatch(operator, value, name, prefix, wild) ?? glob.test(value);
}

/** Evaluates substring and suffix class attribute operators. */
function classAttributeOperatorMatch(
  operator: string | undefined,
  value: string,
  name: string,
  prefix: string,
  wild: boolean,
): boolean | undefined {
  if (operator === ASTERISK_CHAR) {
    return wild ? prefix.includes(value) || value.includes(prefix) : name.includes(value);
  }
  if (operator === DOLLAR_CHAR) {
    return wild ? value.endsWith(prefix) || prefix.endsWith(value) : name.endsWith(value);
  }
  return undefined;
}
