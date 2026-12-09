import { readFileSync } from "node:fs";

import { parse, printParseErrorCode } from "jsonc-parser";
import type { ParseError } from "jsonc-parser";
import type { UserConfig } from "vite-plus";

/** Vite+ lint settings. */
type LintConfig = NonNullable<UserConfig["lint"]>;
/** Oxlint file-length rule settings. */
type LintRule = NonNullable<LintConfig["rules"]>["max-lines"];
/** An Oxlint override. */
type LintOverride = NonNullable<LintConfig["overrides"]>[number];

/** The file-length settings shared by Fallow and Oxlint. */
interface FileLinePolicy {
  severity: "warn" | "error";
  limit: number;
  overrides: Array<{ files: string[]; limit: number; reason: string }>;
}

/** Identify a non-array configuration object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Validate a physical-line ceiling. */
function lineLimit(value: unknown, path: string, allowZero: boolean): number {
  if (!Number.isSafeInteger(value) || typeof value !== "number" || value < (allowZero ? 0 : 1)) {
    throw new Error(`${path} must be ${allowZero ? "a nonnegative" : "a positive"} integer.`);
  }
  return value;
}

/** Identify a nonempty list of file globs. */
function validFiles(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((file: unknown) => typeof file === "string" && file.length > 0)
  );
}

/** Read the ordered file-length overrides. */
function lineOverrides(value: unknown): FileLinePolicy["overrides"] {
  if (!Array.isArray(value)) throw new TypeError("health.thresholdOverrides must be an array.");
  const overrides: FileLinePolicy["overrides"] = [];
  for (const entry of value) {
    if (!isRecord(entry)) throw new Error("A health.thresholdOverrides entry must be an object.");
    if (entry.maxFileLines === undefined) continue;
    overrides.push(lineOverride(entry));
  }
  return overrides;
}

/** Validate an individual file-length override. */
function lineOverride(entry: Record<string, unknown>): FileLinePolicy["overrides"][number] {
  if (
    !validFiles(entry.files) ||
    typeof entry.reason !== "string" ||
    entry.reason.trim().length === 0 ||
    (Array.isArray(entry.functions) && entry.functions.length > 0)
  ) {
    throw new Error("A file-length override requires files, a reason, and no function selector.");
  }
  return {
    files: entry.files,
    limit: lineLimit(entry.maxFileLines, "thresholdOverrides.maxFileLines", true),
    reason: entry.reason,
  };
}

/** Read the file-length policy from the Fallow JSONC configuration. */
export function readFileLinePolicy(
  path: URL = new URL("../../.fallowrc.jsonc", import.meta.url),
): FileLinePolicy {
  const errors: ParseError[] = [];
  const value: unknown = parse(readFileSync(path, "utf8"), errors, { allowTrailingComma: true });
  if (errors.length > 0) {
    throw new Error(
      `Invalid Fallow configuration: ${errors.map((error) => printParseErrorCode(error.error)).join(", ")}`,
    );
  }
  if (!isRecord(value) || !isRecord(value.health) || !isRecord(value.rules)) {
    throw new Error("Fallow configuration must contain health and rules objects.");
  }
  const severity = value.rules["complexity-file-lines"];
  if (severity !== "warn" && severity !== "error") {
    throw new Error("Fallow complexity-file-lines must be warn or error.");
  }
  const limit = lineLimit(value.health.maxFileLines, "health.maxFileLines", false);
  return { severity, limit, overrides: lineOverrides(value.health.thresholdOverrides) };
}

/** Build the Oxlint rule and ordered overrides from the shared policy. */
export function fileLineLint(policy: FileLinePolicy): {
  rule: LintRule;
  overrides: LintOverride[];
} {
  const rule = (limit: number): LintRule =>
    limit === 0
      ? "off"
      : [policy.severity, { max: limit, skipBlankLines: false, skipComments: false }];
  return {
    rule: rule(policy.limit),
    overrides: policy.overrides.map(({ files, limit }) => ({
      files,
      rules: { "max-lines": rule(limit) },
    })),
  };
}
