import { tokenize, tokenTypes } from "css-tree/tokenizer";

import { parseCssString } from "./css-string.ts";
import { isCssToken } from "./css-token.ts";
import type {
  CssDocCustomScalarDescriptor,
  CssDocCustomValueDescriptor,
} from "./custom-block-contract.ts";

/** A decoded value from the bounded custom-block value vocabulary. */
export type CustomBlockValue = string | boolean | number | ReadonlyArray<string | boolean | number>;

/** A decoded value or a reason an authored value cannot satisfy its declaration. */
type CustomBlockValueResult =
  | { ok: true; value: CustomBlockValue }
  | { ok: false; reason: "missing" | "syntax" | "type" | "enum" | "integer" };

/** A decoded scalar or a validation error. */
type ScalarResult =
  | { ok: true; value: string | boolean | number }
  | { ok: false; reason: "missing" | "syntax" | "type" | "enum" | "integer" };

/** Tests whether the decimal token denotes the same integer as its numeric conversion. */
function isExactInteger(input: string, value: number): boolean {
  if (!Number.isInteger(value)) return false;
  const digits = integerDigits(input);
  return digits !== undefined && BigInt(digits) === BigInt(value);
}

/** Reconstructs an integer decimal token without rounding. */
function integerDigits(input: string): string | undefined {
  let unsigned = input;
  const negative = unsigned.startsWith("-");
  if (negative || unsigned.startsWith("+")) unsigned = unsigned.slice(1);
  const exponentAt = unsigned.toLowerCase().indexOf("e");
  const mantissa = exponentAt === -1 ? unsigned : unsigned.slice(0, exponentAt);
  const exponent = exponentAt === -1 ? 0 : Number(unsigned.slice(exponentAt + 1));
  const dot = mantissa.indexOf(".");
  const digits = mantissa.replace(".", "");
  const scale = exponent - (dot === -1 ? 0 : mantissa.length - dot - 1);
  if (allZeros(digits)) return "0";
  const integer = applyIntegerScale(digits, scale);
  if (integer === undefined) return undefined;
  let first = 0;
  while (integer[first] === "0") first++;
  const significant = integer.slice(first);
  if (significant.length > 309) return undefined;
  return `${negative ? "-" : ""}${significant}`;
}

/** Applies a decimal scale only when no fractional digits remain. */
function applyIntegerScale(digits: string, scale: number): string | undefined {
  if (!Number.isSafeInteger(scale) || scale > 308 || scale < -digits.length) return undefined;
  if (scale < 0) {
    const suffix = digits.slice(scale);
    if (!allZeros(suffix)) return undefined;
    return digits.slice(0, scale);
  }
  return digits + "0".repeat(scale);
}

/** Checks a decimal digit sequence for zero. */
function allZeros(digits: string): boolean {
  for (const digit of digits) if (digit !== "0") return false;
  return true;
}

/** Decodes text and verifies an optional enum constraint. */
function decodeText(raw: string, descriptor: CssDocCustomScalarDescriptor): ScalarResult {
  const quoted = raw.startsWith('"') || raw.startsWith("'");
  if (
    !quoted &&
    (raw.includes('"') || raw.includes("'") || raw.includes("\n") || raw.includes("\r"))
  ) {
    return { ok: false, reason: "syntax" };
  }
  const value = quoted ? parseCssString(raw) : raw;
  if (value === undefined) return { ok: false, reason: "syntax" };
  if (descriptor.kind === "enum" && !descriptor.values.includes(value)) {
    return { ok: false, reason: "enum" };
  }
  return { ok: true, value };
}

/** Decodes one scalar token without coercing invalid values. */
function decodeScalar(input: string, descriptor: CssDocCustomScalarDescriptor): ScalarResult {
  const raw = input.trim();
  if (!raw) return { ok: false, reason: "missing" };
  if (descriptor.kind === "string" || descriptor.kind === "enum") {
    return decodeText(raw, descriptor);
  }
  if (descriptor.kind === "boolean") {
    if (raw === "true") return { ok: true, value: true };
    if (raw === "false") return { ok: true, value: false };
    return { ok: false, reason: "type" };
  }
  return decodeNumber(raw, descriptor.kind);
}

/** Decodes numeric tokens and rejects rounded integer conversions. */
function decodeNumber(raw: string, kind: "number" | "integer"): ScalarResult {
  if (!isCssToken(raw, tokenTypes.Number)) return { ok: false, reason: "type" };
  const value = Number(raw);
  if (!Number.isFinite(value)) return { ok: false, reason: "type" };
  if (kind === "integer" && !isExactInteger(raw, value)) {
    return { ok: false, reason: "integer" };
  }
  return { ok: true, value };
}

/** Splits a flat bracketed list at commas outside CSS strings. */
function splitList(input: string): string[] | undefined {
  if (!input.startsWith("[") || !input.endsWith("]")) return undefined;
  const body = input.slice(1, -1);
  if (!body.trim()) return [];
  const items: string[] = [];
  let start = 0;
  let invalid = false;
  tokenize(body, (kind, from, to) => {
    if (kind === tokenTypes.Comma) {
      items.push(body.slice(start, from));
      start = to;
    } else if (
      kind === tokenTypes.LeftSquareBracket ||
      kind === tokenTypes.RightSquareBracket ||
      kind === tokenTypes.BadString
    ) {
      invalid = true;
    }
  });
  items.push(body.slice(start));
  return invalid ? undefined : items;
}

/** Decodes one authored value according to an explicit custom-block descriptor. */
export function decodeCustomBlockValue(
  input: string,
  descriptor: CssDocCustomValueDescriptor,
): CustomBlockValueResult {
  if (descriptor.kind !== "list") return decodeScalar(input, descriptor);
  const items = splitList(input.trim());
  if (!items) return { ok: false, reason: "syntax" };
  const values: Array<string | boolean | number> = [];
  for (const item of items) {
    const result = decodeScalar(item, descriptor.items);
    if (!result.ok) return result;
    values.push(result.value);
  }
  return { ok: true, value: values };
}
