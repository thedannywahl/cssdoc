import { LOWERCASE_HYPHENATED_NAME } from "@cssdoc/regex";

/** Scalar values supported by explicit custom-block declarations. */
export type CssDocCustomScalarDescriptor =
  | { readonly kind: "string" | "boolean" | "number" | "integer" }
  | { readonly kind: "enum"; readonly values: readonly string[] };

/** A scalar value or a flat list of scalar values. */
export type CssDocCustomValueDescriptor =
  | CssDocCustomScalarDescriptor
  | { readonly kind: "list"; readonly items: CssDocCustomScalarDescriptor };

/** An explicit, portable contract for a custom block's argument. */
export interface CssDocCustomBlockContract {
  /** Namespaced declaration identity, in `namespace/name` form. */
  readonly identity: string;
  /** Positive integer revision chosen by the declaration author. */
  readonly revision: number;
  /** Where the value may appear relative to the prose divider. */
  readonly placement: "header" | "body" | "either";
  /** Value kind and its constraints. */
  readonly value: CssDocCustomValueDescriptor;
  /** Whether the value may be absent. */
  readonly optional?: boolean;
  /** Inline metadata names permitted on this block's header. */
  readonly inlineTags?: readonly string[];
}

/** Distinguishes plain descriptor objects from arrays and null. */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Rejects unsupported properties rather than silently ignoring configuration mistakes. */
function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

/** Scalar kinds without additional constraints. */
const scalarKinds = ["string", "boolean", "number", "integer"] as const;

/** Checks a scalar descriptor and copies its mutable values. */
function scalar(value: unknown): CssDocCustomScalarDescriptor {
  if (!isObject(value) || typeof value.kind !== "string") {
    throw new TypeError("Custom block value must specify a scalar kind.");
  }
  if (value.kind === "enum") {
    if (!hasOnlyKeys(value, ["kind", "values"])) {
      throw new TypeError("Custom block enum values must be a nonempty list of unique strings.");
    }
    return Object.freeze({ kind: "enum", values: Object.freeze(stringList(value.values, false)) });
  }
  const kind = scalarKinds.find((candidate) => candidate === value.kind);
  if (kind && hasOnlyKeys(value, ["kind"])) return Object.freeze({ kind });
  throw new TypeError(`Unsupported custom block scalar kind: ${JSON.stringify(value.kind)}.`);
}

/** Checks a unique list of strings and makes an independent copy. */
function stringList(value: unknown, allowEmpty: boolean): string[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
    throw new TypeError("Expected a list of unique strings.");
  }
  const items: unknown[] = value;
  if (!items.every((item): item is string => typeof item === "string")) {
    throw new TypeError("Expected a list of unique strings.");
  }
  if (new Set(items).size !== items.length) throw new TypeError("Expected unique strings.");
  return [...items];
}

/** Validates declaration identity and revision. */
function checkIdentity(value: CssDocCustomBlockContract): void {
  const identity = typeof value.identity === "string" ? value.identity.split("/") : [];
  if (identity.length !== 2 || identity.some((part) => !LOWERCASE_HYPHENATED_NAME.test(part))) {
    throw new TypeError("Custom block identity must use lowercase namespace/name.");
  }
  if (!Number.isSafeInteger(value.revision) || value.revision < 1) {
    throw new TypeError("Custom block revision must be a positive safe integer.");
  }
}

/** Validates placement and optionality. */
function checkPlacement(value: CssDocCustomBlockContract): void {
  if (value.placement !== "header" && value.placement !== "body" && value.placement !== "either") {
    throw new TypeError("Custom block placement must be header, body, or either.");
  }
  if (value.optional !== undefined && typeof value.optional !== "boolean") {
    throw new TypeError("Custom block optional must be a boolean.");
  }
}

/** Validates and copies scalar and list descriptors. */
function copyValue(descriptor: unknown): CssDocCustomValueDescriptor {
  if (isObject(descriptor) && descriptor.kind === "list") {
    if (!hasOnlyKeys(descriptor, ["kind", "items"])) {
      throw new TypeError("Invalid custom block list descriptor.");
    }
    return Object.freeze({ kind: "list", items: scalar(descriptor.items) });
  }
  return scalar(descriptor);
}

/** Validates and defensively copies a declared custom-block contract. */
export function copyCustomBlockContract(
  value: CssDocCustomBlockContract,
): CssDocCustomBlockContract {
  if (
    !isObject(value) ||
    !hasOnlyKeys(value, ["identity", "revision", "placement", "value", "optional", "inlineTags"])
  ) {
    throw new TypeError("Invalid custom block contract.");
  }
  checkIdentity(value);
  checkPlacement(value);
  const inlineTags =
    value.inlineTags === undefined ? undefined : stringList(value.inlineTags, true);
  if (inlineTags?.some((tag) => tag.length === 0)) {
    throw new TypeError("Custom block inlineTags must be nonempty names.");
  }
  return Object.freeze({
    identity: value.identity,
    revision: value.revision,
    placement: value.placement,
    value: copyValue(value.value),
    ...(value.optional === undefined ? {} : { optional: value.optional }),
    ...(inlineTags === undefined ? {} : { inlineTags: Object.freeze(inlineTags) }),
  });
}
