import { isAbsolute, relative, resolve, sep } from "node:path";

/** Supported coverage dimensions. */
export type MetricName = "statements" | "branches" | "functions" | "lines";
/** Covered and total counts for one coverage dimension. */
export type CoverageMetric = { covered: number; total: number };
/** Coverage counts keyed by dimension. */
export type CoverageMetrics = Record<MetricName, CoverageMetric>;
/** Per-file coverage metrics plus the aggregate `total` entry. */
type CoverageSummary = Record<string, CoverageMetrics>;

/** Whether a value is a non-array object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Checks a nonnegative, precisely representable count. */
function isCoverageCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Checks the shared invariant for input and accumulated coverage metrics. */
export function isCoverageMetric(value: unknown): value is CoverageMetric {
  return (
    isRecord(value) &&
    isCoverageCount(value.covered) &&
    isCoverageCount(value.total) &&
    value.covered <= value.total
  );
}

/** Parses one coverage dimension with validation. */
function parseCoverageMetric(
  value: Record<string, unknown>,
  name: MetricName,
  context: string,
): CoverageMetric {
  const candidate = value[name];
  if (!isCoverageMetric(candidate)) {
    throw new Error(`Coverage report is missing valid ${name} counts for ${context}.`);
  }
  const { covered, total } = candidate;
  return { covered, total };
}

/** Parses validated coverage metrics from untrusted JSON. */
function parseCoverageMetrics(value: unknown, context: string): CoverageMetrics {
  if (!isRecord(value)) {
    throw new Error(`Coverage report is missing valid metrics for ${context}.`);
  }
  return {
    statements: parseCoverageMetric(value, "statements", context),
    branches: parseCoverageMetric(value, "branches", context),
    functions: parseCoverageMetric(value, "functions", context),
    lines: parseCoverageMetric(value, "lines", context),
  };
}

/** Validates and normalizes a coverage summary. */
export function parseCoverageSummary(value: unknown, file: string): CoverageSummary {
  if (!isRecord(value)) throw new Error(`Invalid coverage report: ${file}`);
  if (!("total" in value) || Object.keys(value).length === 1) {
    throw new Error(`Coverage report has no source files: ${file}`);
  }
  const parsedSummary: CoverageSummary = { total: parseCoverageMetrics(value.total, "total") };
  for (const [path, metrics] of Object.entries(value)) {
    if (path !== "total") parsedSummary[path] = parseCoverageMetrics(metrics, path);
  }
  if (Object.keys(parsedSummary).length === 1) {
    throw new Error(`Coverage report has no source files: ${file}`);
  }
  return parsedSummary;
}

/** Maps a known top-level scope and package name. */
function packageScopeName(scope: string, name: string | undefined): string | undefined {
  if (["packages", "emitters", "generators", "plugins", "servers"].includes(scope) && name) {
    return `${scope}/${name}`;
  }
  if (["docs", "scripts", "benchmarks"].includes(scope)) return scope;
  return undefined;
}

/** Maps a workspace-relative coverage path to a package or directory. */
function packageNameFromRelativePath(relativePath: string): string {
  const sourceIndex = relativePath.indexOf("/src/");
  if (sourceIndex !== -1) return relativePath.slice(0, sourceIndex);
  const [scope, name, nested] = relativePath.split("/");
  if (scope === "syntaxes" && name && nested) return `${scope}/${name}/${nested}`;
  const scoped = packageScopeName(scope, name);
  if (scoped !== undefined) return scoped;
  if (!name) return "tooling";
  throw new Error(`Coverage source is outside the configured package scope: ${relativePath}`);
}

/** Maps a coverage report path to its workspace package. */
export function packageForPath(file: string, root: string): string {
  const absolutePath = resolve(root, file);
  const relativePath = relative(root, absolutePath).split(sep).join("/");
  if (isAbsolute(relativePath) || relativePath === ".." || relativePath.startsWith("../")) {
    throw new Error(`Coverage path is outside the workspace: ${file}`);
  }
  if (relativePath.startsWith("docs/.vitepress/")) return "docs/.vitepress";
  return packageNameFromRelativePath(relativePath);
}
