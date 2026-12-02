import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { parseSync } from "oxc-parser";

import { fileLineLint, readFileLinePolicy } from "./file-line-policy.mts";

/** Source extensions that the lint and health tools analyze. */
const sourceExtensions = new Set([
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".vue",
]);
/** Separates names in lint-disable comments. */
const directiveSeparator = /[\s,]+/u;

/** Test a comment for either tool's forbidden file-length suppression. */
function forbiddenSuppression(comment: string): boolean {
  if (comment.includes("fallow-ignore-file")) return true;
  const tokens = comment.split(" -- ", 1)[0].split(directiveSeparator);
  return tokens.some((token, index) => {
    if (!token.startsWith("oxlint-disable") && !token.startsWith("eslint-disable")) return false;
    return tokens.slice(index + 1).some((part) => part === "max-lines");
  });
}

/** Find forbidden directives in a source file without treating string literals as comments. */
export function sourceSuppressions(path: string, source: string): string[] {
  if (
    !source.includes("fallow-ignore-file") &&
    !(
      source.includes("max-lines") &&
      (source.includes("oxlint-disable") || source.includes("eslint-disable"))
    )
  ) {
    return [];
  }
  if (extname(path) === ".vue") {
    throw new Error(
      `${path}: review suppression-like text in the Vue source before running this check.`,
    );
  }
  const parsed = parseSync(path, source);
  if (parsed.errors.length > 0) {
    throw new Error(`${path}: failed to parse source while checking suppressions.`);
  }
  return parsed.comments
    .filter((comment) => forbiddenSuppression(comment.value))
    .map((comment) => comment.value);
}

/** Normalize Oxlint's printed severity names. */
function normalizedRule(rule: unknown): unknown {
  if (Array.isArray(rule)) {
    const values: unknown[] = rule;
    const [severity, ...options] = values;
    return [normalizedRule(severity), ...options];
  }
  return rule === "off" ? "allow" : rule === "error" ? "deny" : rule;
}

/** Verify the effective Oxlint rules match the Fallow-derived policy in order. */
export function checkLintConfig(
  actual: unknown,
  policy: ReturnType<typeof readFileLinePolicy>,
): void {
  if (
    actual === null ||
    typeof actual !== "object" ||
    !("rules" in actual) ||
    !("overrides" in actual)
  ) {
    throw new Error("Resolved Oxlint configuration is missing rules or overrides.");
  }
  if (
    actual.rules === null ||
    typeof actual.rules !== "object" ||
    !Array.isArray(actual.overrides)
  ) {
    throw new Error("Resolved Oxlint configuration has invalid rules or overrides.");
  }
  const expected = fileLineLint(policy);
  const rule = "max-lines" in actual.rules ? actual.rules["max-lines"] : undefined;
  const overrides: unknown[] = actual.overrides;
  const actualOverrides = overrides.flatMap((entry: unknown) => {
    if (entry === null || typeof entry !== "object" || !("rules" in entry) || !("files" in entry)) {
      return [];
    }
    if (entry.rules === null || typeof entry.rules !== "object" || !("max-lines" in entry.rules)) {
      return [];
    }
    return [{ files: entry.files, rule: entry.rules["max-lines"] }];
  });
  const expectedOverrides = expected.overrides.map((entry) => ({
    files: entry.files,
    rule: normalizedRule(entry.rules?.["max-lines"]),
  }));
  if (
    JSON.stringify(rule) !== JSON.stringify(normalizedRule(expected.rule)) ||
    JSON.stringify(actualOverrides) !== JSON.stringify(expectedOverrides)
  ) {
    throw new Error("Resolved Oxlint file-length rules do not match the Fallow policy.");
  }
}

/** Check tracked source comments and the live Oxlint configuration. */
export function checkFileLines(): void {
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0");
  const failures = files
    .filter((file) => sourceExtensions.has(extname(file)))
    .flatMap((file) => sourceSuppressions(file, readFileSync(file, "utf8")).map(() => file));
  if (failures.length > 0) {
    throw new Error(`Forbidden file-length suppressions: ${failures.join(", ")}`);
  }
  const lint: unknown = JSON.parse(
    execFileSync("vp", ["lint", "--print-config"], { encoding: "utf8" }),
  );
  checkLintConfig(lint, readFileLinePolicy());
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  checkFileLines();
}
