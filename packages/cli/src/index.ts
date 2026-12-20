/**
 * `@cssdoc/cli` — host-agnostic CSS documentation linting and versioned config migration. The lint
 * command runs the same `@cssdoc/lint-core` rules as the Stylelint and ESLint adapters, loading the
 * nearest `cssdoc.jsonc`/`cssdoc.json` per file via `@cssdoc/config`.
 *
 * @module \@cssdoc/cli
 */
import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, matchesGlob, parse as parsePath, relative, resolve, sep } from "node:path";

import { createConfigLoader, createProjectLoader, projectLintContext } from "@cssdoc/config";
import { dialectForFilename, resolveParser } from "@cssdoc/dialects";
import { detectEmbeddedHost, lintCssDocsFromSource } from "@cssdoc/embedded";
import { createNodeEmbeddedOptionsLoader } from "@cssdoc/embedded-estree/node";
import { lintCssDocs, lintOptionsForFile, type Violation } from "@cssdoc/lint-core";

/** One file's lint results. */
export interface FileResult {
  /** Path relative to the lint run's working directory. */
  file: string;
  /** Violations reported for this file. */
  violations: Violation[];
}

/** Output formats supported by the lint command. */
export type OutputFormat = "pretty" | "json" | "github";

/** Input paths and reporting options for a CLI lint run. */
export interface LintCliOptions {
  /** Positional glob patterns / file paths. */
  globs: string[];
  /** Report format; defaults to `pretty`. */
  format?: OutputFormat;
  /** Suppress warning-severity violations from the report (they never fail the run on their own). */
  quiet?: boolean;
  /** Fail if more than this many warnings are reported (`-1`, the default, means unlimited). */
  maxWarnings?: number;
  /** Apply deterministic autofixes before reporting. */
  fix?: boolean;
  /** Working directory for resolving paths; defaults to the process working directory. */
  cwd?: string;
  /** Parse JavaScript hosts and resolve supported interpolations; defaults to true. */
  resolveInterpolations?: boolean;
  /** Include Git-ignored inputs; dependency directories remain excluded. */
  ignore?: boolean;
}

/** Output, per-file violations, counts, and exit code from a CLI lint run. */
export interface LintCliResult {
  /** `1` for errors or a warning-limit overage, otherwise `0`. */
  exitCode: number;
  /** Formatted report. */
  output: string;
  /** Results for each matched file after quiet filtering, if enabled. */
  results: FileResult[];
  /** Number of reported error-severity violations. */
  errorCount: number;
  /** Number of reported warning-severity violations. */
  warningCount: number;
}

/** Loads and caches valid configs per source folder. */
const loadConfig = createConfigLoader();

/** Stores one Git ignore glob and whether it negates an earlier match. */
interface IgnorePattern {
  pattern: string;
  negated: boolean;
}

/** Converts a relative path to slash-separated form for glob matching. */
function posixRelative(from: string, to: string): string {
  return relative(from, to).split(sep).join("/");
}

/** Finds the enclosing Git root, falling back to the requested working directory. */
function findIgnoreRoot(cwd: string): string {
  let current = resolve(cwd);
  const { root } = parsePath(current);
  for (;;) {
    if (existsSync(resolve(current, ".git"))) return current;
    if (current === root) return resolve(cwd);
    current = dirname(current);
  }
}

/** Reads non-empty Git ignore patterns from the root's `.gitignore`, if present. */
function readIgnorePatterns(root: string): IgnorePattern[] {
  const file = resolve(root, ".gitignore");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"))
    .map((line) => {
      const negated = line.startsWith("!");
      return { pattern: negated ? line.slice(1) : line, negated };
    })
    .filter((entry) => entry.pattern.length > 0);
}

/** Checks a repository-relative path against one Git ignore pattern. */
function ignorePatternMatches(file: string, pattern: string): boolean {
  const directoryOnly = pattern.endsWith("/");
  let glob = pattern.startsWith("/") ? pattern.slice(1) : pattern;
  if (glob.endsWith("/")) glob = glob.slice(0, -1);
  if (!glob) return false;
  if (!glob.includes("/")) glob = `**/${glob}`;
  if (directoryOnly) glob = `${glob}/**`;
  return (
    matchesGlob(file, glob) || matchesGlob(file, glob.startsWith("**/") ? glob.slice(3) : glob)
  );
}

/** Applies Git ignore rules and always excludes dependency directories. */
function isIgnored(
  file: string,
  ignoreRoot: string,
  patterns: readonly IgnorePattern[],
  respectIgnore: boolean,
): boolean {
  const relativeFile = posixRelative(ignoreRoot, file);
  if (relativeFile === "node_modules" || relativeFile.startsWith("node_modules/")) return true;
  if (relativeFile.includes("/node_modules/")) return true;
  if (!respectIgnore) return false;
  let ignored = false;
  for (const { pattern, negated } of patterns) {
    if (ignorePatternMatches(relativeFile, pattern)) ignored = !negated;
  }
  return ignored;
}

/**
 * Expand lint input paths/globs into a stable list of absolute filenames.
 *
 * Patterns resolve from cwd and duplicate matches are removed. The nearest Git root's .gitignore
 * is applied; nested ignore files are not loaded, and dependency directories are always excluded.
 * Selection does not validate CSS syntax or load project configuration.
 *
 * @param globs - Paths or Node glob patterns, preferably passed without shell expansion.
 * @param cwd - Directory used to resolve input patterns and locate the enclosing Git root.
 * @param options - Set ignore to false to include Git-ignored inputs.
 * @returns Deduplicated absolute paths in sorted order; an unmatched pattern contributes no paths.
 * @throws If directory traversal or reading the root ignore file fails.
 */
export function resolveFiles(
  globs: string[],
  cwd: string,
  options: { ignore?: boolean } = {},
): string[] {
  return selectFiles(globs, cwd, options).files;
}

/** Select files and explain every pattern that selected none. */
function selectFiles(globs: string[], cwd: string, options: { ignore?: boolean }) {
  const found = new Set<string>();
  const ignoreRoot = findIgnoreRoot(cwd);
  const ignorePatterns = options.ignore === false ? [] : readIgnorePatterns(ignoreRoot);
  const missing: string[] = [];
  for (const pattern of globs) {
    const matches = globSync(pattern, { cwd });
    const selected = matches
      .map((match) => resolve(cwd, match))
      .filter((file) => !isIgnored(file, ignoreRoot, ignorePatterns, options.ignore !== false));
    for (const file of selected) found.add(file);
    if (selected.length === 0) {
      missing.push(
        matches.length > 0
          ? `${JSON.stringify(pattern)} matched only ignored paths (use --no-ignore for Git-ignored paths; node_modules remains excluded)`
          : `${JSON.stringify(pattern)} matched no paths`,
      );
    }
  }
  return { files: [...found].toSorted(), missing };
}

/** Converts a 1-based source position into a bounded UTF-16 offset. */
function offsetAt(source: string, position: NonNullable<Violation["span"]>["start"]): number {
  const lineStarts = [0];
  for (let i = 0; i < source.length; i++) {
    if (source[i] === "\n") lineStarts.push(i + 1);
  }
  const lineStart = lineStarts[position.line - 1] ?? source.length;
  const nextLineStart = lineStarts[position.line] ?? source.length + 1;
  return Math.min(lineStart + position.column - 1, nextLineStart - 1);
}

/** Applies non-overlapping autofix edits in reverse source order. */
function applyFixes(source: string, violations: readonly Violation[]): string {
  const edits = violations.flatMap((violation) => violation.fix?.edits ?? []);
  if (edits.length === 0) return source;
  const ordered = edits
    .map((edit, index) => ({
      edit,
      index,
      start: offsetAt(source, edit.span.start),
      end: offsetAt(source, edit.span.end),
    }))
    .toSorted((a, b) => a.start - b.start || a.end - b.end || a.index - b.index);
  const accepted: Array<{ edit: (typeof edits)[number]; start: number; end: number }> = [];
  let lastEnd = -1;
  for (const candidate of ordered) {
    if (candidate.start < lastEnd) continue;
    accepted.push(candidate);
    lastEnd = candidate.end;
  }
  let fixed = source;
  for (let i = accepted.length - 1; i >= 0; i--) {
    const { edit, start, end } = accepted[i];
    fixed = `${fixed.slice(0, start)}${edit.text}${fixed.slice(end)}`;
  }
  return fixed;
}

/** A configured project failed to load; source linting cannot safely continue. */
export class CssDocProjectLoadError extends Error {
  /** Creates a failure from the project's reported loading problems. */
  constructor(message: string) {
    super(message);
    this.name = "CssDocProjectLoadError";
  }
}

/** A requested lint input did not select any files. */
export class CssDocInputError extends Error {
  /** Creates an error describing inputs that selected no files. */
  constructor(message: string) {
    super(message);
    this.name = "CssDocInputError";
  }
}

/**
 * Lint selected files against their governing projects, optionally applying deterministic fixes.
 *
 * Each source uses its nearest config, declared providers, and project siblings. Missing config
 * keeps reference scope incomplete. Supported embedded hosts are projected with original positions.
 * With fix enabled, accepted nonoverlapping edits are written and the changed file is linted again;
 * this operation is not a dry run. Configuration/project caches are scoped to this invocation.
 *
 * @param globs - Paths/globs interpreted by resolveFiles.
 * @param cwd - Directory for resolving inputs and reporting relative filenames.
 * @param options - Enable fix to write deterministic scaffold repairs before collecting final results.
 * @returns One result per selected file, sorted by filename, including files with no violations.
 * @throws If reading/parsing a source, loading config/providers, or writing a repair fails.
 */
export function lintFiles(
  globs: string[],
  cwd: string,
  options: Pick<LintCliOptions, "fix" | "resolveInterpolations" | "ignore"> = {},
): FileResult[] {
  const selection = selectFiles(globs, cwd, options);
  if (selection.missing.length > 0 || globs.length === 0) {
    throw new CssDocInputError(
      selection.missing.length > 0 ? selection.missing.join("\n") : "No lint inputs were provided.",
    );
  }
  const embedded =
    options.resolveInterpolations === false ? undefined : createNodeEmbeddedOptionsLoader();
  const loadProject = createProjectLoader({ embedded });
  const projects = new Map<string, ReturnType<typeof loadProject>>();
  return selection.files.map((file) => {
    const configFile = loadConfig(dirname(file));
    const optionsForSource = () => {
      if (configFile.fileNotFound) {
        return lintOptionsForFile(configFile, file, { referenceScopeComplete: false });
      }
      let project = projects.get(configFile.filePath);
      if (!project) {
        project = loadProject(configFile);
        projects.set(configFile.filePath, project);
      }
      if (project.messages.length > 0) {
        throw new CssDocProjectLoadError(project.messages.join("\n"));
      }
      return lintOptionsForFile(configFile, file, projectLintContext(project, configFile, file));
    };
    let source = readFileSync(file, "utf8");
    const host = detectEmbeddedHost(file);
    const embeddedOptions = { filename: file, host, ...embedded?.(file) };
    const lint = (text: string): Violation[] => {
      const lintOptions = optionsForSource();
      return host
        ? lintCssDocsFromSource(text, { ...lintOptions, ...embeddedOptions })
        : lintCssDocs(text, { ...lintOptions, parse: resolveParser(dialectForFilename(file)) });
    };
    let violations = lint(source);
    if (options.fix) {
      const fixed = applyFixes(source, violations);
      if (fixed !== source) {
        writeFileSync(file, fixed);
        projects.delete(configFile.filePath);
        source = fixed;
        violations = lint(source);
      }
    }
    return { file: relative(cwd, file), violations };
  });
}

/** Formats per-file violations and aggregate counts for terminal output. */
function formatPretty(results: FileResult[]): string {
  const lines: string[] = [];
  let errors = 0;
  let warnings = 0;
  for (const { file, violations } of results) {
    const counts = appendPrettyFile(file, violations, lines);
    errors += counts.errors;
    warnings += counts.warnings;
  }
  if (errors || warnings) {
    lines.push("", `${errors + warnings} problems (${errors} errors, ${warnings} warnings)`);
  }
  return lines.join("\n");
}

/** Appends one file's pretty violations and returns its severity counts. */
function appendPrettyFile(
  file: string,
  violations: FileResult["violations"],
  lines: string[],
): { errors: number; warnings: number } {
  if (violations.length === 0) return { errors: 0, warnings: 0 };
  lines.push(file);
  let errors = 0;
  let warnings = 0;
  for (const violation of violations) {
    if (violation.severity === "error") errors++;
    else warnings++;
    lines.push(
      `  ${violation.line}:0  ${violation.severity}  [${violation.rule}] ${violation.message}`,
    );
  }
  return { errors, warnings };
}

/** Formats violations as GitHub Actions workflow commands. */
function formatGithub(results: FileResult[]): string {
  const lines: string[] = [];
  for (const { file, violations } of results) {
    for (const v of violations) {
      const level = v.severity === "error" ? "error" : "warning";
      lines.push(`::${level} file=${file},line=${v.line}::[${v.rule}] ${v.message}`);
    }
  }
  return lines.join("\n");
}

/**
 * Format an existing lint result without rerunning checks or changing source files.
 *
 * @param results - Per-file violations in the desired report order.
 * @param format - pretty for terminal text, json for the per-file array, or github for workflow messages.
 * @returns A report without an added final newline. Clean pretty/github output is empty; JSON still
 * serializes the supplied array, including clean files.
 */
export function formatResults(results: FileResult[], format: OutputFormat): string {
  if (format === "json") return JSON.stringify(results);
  if (format === "github") return formatGithub(results);
  return formatPretty(results);
}

/**
 * Run a programmatic lint invocation and return the report, counts, and suggested process status.
 *
 * This function does not terminate the process or print the report. Quiet filtering happens before
 * counts and warning-limit evaluation. Errors or more than maxWarnings produce exitCode 1; -1
 * allows unlimited warnings. Use the executable when command-error formatting is also needed.
 *
 * @param options - Required input globs plus working directory, output, warning-limit, and fix options.
 * @returns Final per-file results, formatted output, error/warning counts, and exitCode 0 or 1.
 * @throws If lintFiles fails to read, parse, configure, resolve providers, or write fixes.
 *
 * @example
 * ```ts
 * import { runLint } from "@cssdoc/cli";
 * const result = runLint({ globs: ["src/*.css"], format: "json", maxWarnings: 0 });
 * console.log(result.output);
 * process.exitCode = result.exitCode;
 * ```
 */
export function runLint(options: LintCliOptions): LintCliResult {
  const cwd = options.cwd ?? process.cwd();
  const format = options.format ?? "pretty";
  let results = lintFiles(options.globs, cwd, {
    fix: options.fix,
    resolveInterpolations: options.resolveInterpolations,
    ignore: options.ignore,
  });
  if (options.quiet) {
    results = results.map((r) => ({
      file: r.file,
      violations: r.violations.filter((v) => v.severity === "error"),
    }));
  }
  const errorCount = results.reduce(
    (n, r) => n + r.violations.filter((v) => v.severity === "error").length,
    0,
  );
  const warningCount = results.reduce(
    (n, r) => n + r.violations.filter((v) => v.severity === "warning").length,
    0,
  );
  const maxWarnings = options.maxWarnings ?? -1;
  const exitCode = errorCount > 0 || (maxWarnings >= 0 && warningCount > maxWarnings) ? 1 : 0;
  return {
    exitCode,
    output: formatResults(results, format),
    results,
    errorCount,
    warningCount,
  };
}
