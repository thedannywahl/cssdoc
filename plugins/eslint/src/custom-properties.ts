import type { NamedRegExp } from "@cssdoc/regex";
import type { JSSyntaxElement } from "eslint";

import type { CaptureNames } from "./generated/regex-capture-names.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Recognizes common colors and var() references. */
const COLOR_VALUE = /(?<value>#[0-9a-f]{3,8}|rgb|hsl|var)/i as NamedRegExp<
  CaptureNames["custom-properties.COLOR_VALUE"]
>;
/** Recognizes common lengths and var() references. */
const LENGTH_VALUE = /^\d+(?<decimal>\.\d+)?(?<unit>px|em|rem|%|vh|vw)$|var\(/ as NamedRegExp<
  CaptureNames["custom-properties.LENGTH_VALUE"]
>;
/** Recognizes numbers and var() references. */
const NUMBER_VALUE = /^\d+(?<decimal>\.\d+)?$|var\(/ as NamedRegExp<
  CaptureNames["custom-properties.NUMBER_VALUE"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Narrows a value to a record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Reads the children of a CSS AST container. */
function cssChildren(value: unknown): unknown[] {
  return isRecord(value) && Array.isArray(value.children) ? value.children : [];
}

/** Extracts a custom property name from an at-rule prelude. */
function registeredName(prelude: unknown): string | undefined {
  const names = cssChildren(prelude);
  if (names.length !== 1 || !isRecord(names[0]) || names[0].type !== "Identifier") return undefined;
  const { name } = names[0];
  return typeof name === "string" && name.startsWith("--") ? name : undefined;
}

/** Extracts a string syntax descriptor from a declaration. */
function syntaxDescriptor(declaration: unknown): string | undefined {
  if (
    !isRecord(declaration) ||
    declaration.type !== "Declaration" ||
    declaration.property !== "syntax"
  ) {
    return undefined;
  }
  const values = cssChildren(declaration.value);
  if (values.length !== 1 || !isRecord(values[0]) || values[0].type !== "String") return undefined;
  return typeof values[0].value === "string" ? values[0].value : undefined;
}

/** Reads a custom property's registered syntax from its at-rule. */
export function propertyRegistration(node: JSSyntaxElement): [string, string] | undefined {
  if (!("name" in node) || node.name !== "property") return undefined;
  const name = registeredName("prelude" in node ? node.prelude : undefined);
  if (!name) return undefined;
  for (const declaration of cssChildren("block" in node ? node.block : undefined)) {
    const syntax = syntaxDescriptor(declaration);
    if (syntax) return [name, syntax];
  }
  return undefined;
}

/** Returns a declaration name when it is a CSS custom property. */
export function customPropertyName(node: JSSyntaxElement): string | undefined {
  const name = "property" in node && typeof node.property === "string" ? node.property : undefined;
  return name?.startsWith("--") ? name : undefined;
}

/** Reads a string value from a CSS declaration node. */
export function customPropertyValue(node: JSSyntaxElement): string {
  if (!("value" in node)) return "";
  if (typeof node.value === "string") return node.value.trim();
  return isRecord(node.value) && typeof node.value.value === "string"
    ? node.value.value.trim()
    : "";
}

/** Validates a custom-property value against supported syntax categories. */
export function customPropertyError(
  propertyName: string,
  syntax: string,
  value: string,
): string | undefined {
  if (!value) return undefined;
  if (syntax === "<color>" && COLOR_VALUE.exec(value) === null) {
    return `Custom property ${propertyName} requires a color value (syntax: <color>), got: ${value}`;
  }
  if (syntax === "<length>" && LENGTH_VALUE.exec(value) === null) {
    return `Custom property ${propertyName} requires a length value (syntax: <length>), got: ${value}`;
  }
  if (syntax === "<number>" && NUMBER_VALUE.exec(value) === null) {
    return `Custom property ${propertyName} requires a numeric value (syntax: <number>), got: ${value}`;
  }
  return undefined;
}
