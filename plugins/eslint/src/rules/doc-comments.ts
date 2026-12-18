import { dirname, extname, resolve } from "node:path";

import { projectLintContext, type CssDocConfigFile } from "@cssdoc/config";
import { lintCssDocsFromSource } from "@cssdoc/embedded";
import {
  createEstreeInterpolationResolver,
  createEstreeJavaScriptScanner,
  createEstreeUndocumentedSelectorResolver,
  withEstreeRecordMetadata,
  type EstreeProgram,
} from "@cssdoc/embedded-estree";
import {
  lintCssDocs,
  lintOptionsForFile,
  type NamingRules,
  type RuleName,
  type RuleSeveritiesByTag,
} from "@cssdoc/lint-core";
import type { RuleSeverity } from "@cssdoc/providers";
import { RULE_DOCS_BASE_URL } from "@cssdoc/rules/docs";

import { isRecord, loadDocConfig, loadProject, ruleContext, type RuleContext } from "./context.ts";
import type { RuleModule } from "./types.ts";

/** Holds configuration for author-side doc-comment validation. */
interface DocCommentsOptions {
  rules?: Partial<Record<RuleName, RuleSeverity>>;
  ruleSeveritiesByTag?: RuleSeveritiesByTag;
  naming?: NamingRules;
}

/** Shares one lint pass between the two severity-specific ESLint rules. */
const docLintCache = new WeakMap<
  RuleContext["sourceCode"],
  { optionsKey: string; violations: ReturnType<typeof lintCssDocs> }
>();

/** Serializes host options independently of object key order. */
function docOptionsKey(options: DocCommentsOptions): string {
  return JSON.stringify(options, (_key, value: unknown) =>
    isRecord(value) && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => a.localeCompare(b)))
      : value,
  );
}

/** Runs or reuses the authoring lint pass for this source and shared host options. */
function docViolations(
  context: RuleContext,
  configFile: CssDocConfigFile,
  options: DocCommentsOptions,
  program?: EstreeProgram,
): ReturnType<typeof lintCssDocs> {
  const optionsKey = docOptionsKey(options);
  let cached = docLintCache.get(context.sourceCode);
  if (cached && cached.optionsKey !== optionsKey) {
    docLintCache.delete(context.sourceCode);
    throw new Error("cssdoc/doc-errors and cssdoc/doc-warnings must use identical options.");
  }
  if (!cached) {
    cached = { optionsKey, violations: lintDocSource(context, configFile, options, program) };
    docLintCache.set(context.sourceCode, cached);
  }
  return cached.violations;
}

/** Lints one source with its governing project and host options. */
function lintDocSource(
  context: RuleContext,
  configFile: CssDocConfigFile,
  options: DocCommentsOptions,
  program?: EstreeProgram,
): ReturnType<typeof lintCssDocs> {
  const file = context.filename;
  const completeSource = file !== undefined && extname(file).toLowerCase() === ".css";
  const project = configFile.fileNotFound
    ? undefined
    : loadProject(
        configFile,
        completeSource ? new Map([[resolve(file), context.sourceCode.text]]) : undefined,
      );
  if (project && project.messages.length > 0) throw new Error(project.messages.join("\n"));
  const lintOptions = lintOptionsForFile(configFile, context.filename, {
    ...options,
    ...(project
      ? projectLintContext(project, configFile, file, completeSource)
      : { referenceScopeComplete: false }),
  });
  if (!program) return lintCssDocs(context.sourceCode.text, lintOptions);
  return lintCssDocsFromSource(context.sourceCode.text, {
    ...lintOptions,
    host: "js",
    scanJavaScript: createEstreeJavaScriptScanner(program, sourceComments(context)),
    resolveInterpolations: createEstreeInterpolationResolver(program),
    findUndocumentedSelectorReferences: createEstreeUndocumentedSelectorResolver(program),
    applyTemplateMetadata: (source, projection, entries) =>
      withEstreeRecordMetadata(source, projection, program, entries),
  });
}

/** Reads parser-provided JavaScript comments without reparsing the source. */
function sourceComments(context: RuleContext): readonly unknown[] {
  const source = context.sourceCode;
  if (!("getAllComments" in source) || typeof source.getAllComments !== "function") {
    throw new TypeError("JavaScript doc linting requires parser comments.");
  }
  const comments: unknown = Reflect.apply(source.getAllComments, source, []);
  if (!Array.isArray(comments)) throw new TypeError("JavaScript parser comments must be an array.");
  return comments;
}

/** Narrows an ESLint visitor node to an ESTree program. */
function isEstreeProgram(value: unknown): value is EstreeProgram {
  return isRecord(value) && value.type === "Program";
}

/** Reports a diagnostic using the active ESLint language's column convention. */
function reportDocViolation(
  context: RuleContext,
  violation: ReturnType<typeof lintCssDocs>[number],
  javascript = false,
): void {
  const loc = violation.span
    ? {
        start: {
          ...violation.span.start,
          column: violation.span.start.column - (javascript ? 1 : 0),
        },
        end: { ...violation.span.end, column: violation.span.end.column - (javascript ? 1 : 0) },
      }
    : { line: violation.line, column: javascript ? 0 : 1 };
  context.report({ loc, message: `[${violation.rule}] ${violation.message}` });
}

/** Creates an authoring rule for one resolved cssdoc severity. */
export function docCommentsRule(severity: "error" | "warning"): RuleModule {
  return {
    meta: {
      type: "problem",
      docs: {
        description: `Report CSS documentation ${severity} diagnostics.`,
        url: RULE_DOCS_BASE_URL,
      },
      schema: [
        {
          type: "object",
          properties: {
            rules: { type: "object", additionalProperties: { enum: ["off", "warn", "error"] } },
            ruleSeveritiesByTag: { type: "object" },
            naming: { type: "object" },
          },
          additionalProperties: false,
        },
      ],
    },
    create(rawContext) {
      const context = ruleContext(rawContext);
      const options = (context.options[0] ?? {}) as DocCommentsOptions;
      // Load the nearest `cssdoc.json` (from the linted file's folder) as the config base; inline options
      // override it. `toConfiguration()` also carries custom tags to the parser.
      const configFile = loadDocConfig(dirname(context.filename ?? context.cwd ?? process.cwd()));
      const report = (program?: EstreeProgram): void => {
        for (const violation of docViolations(context, configFile, options, program)) {
          if (violation.severity === severity) {
            reportDocViolation(context, violation, Boolean(program));
          }
        }
      };
      return {
        StyleSheet: () => report(),
        Program(node): void {
          if (!isEstreeProgram(node)) {
            throw new TypeError("JavaScript linting requires an ESTree program.");
          }
          report(node);
        },
        "StyleSheet:exit"(): void {
          docLintCache.delete(context.sourceCode);
        },
        "Program:exit"(): void {
          docLintCache.delete(context.sourceCode);
        },
      };
    },
  };
}
