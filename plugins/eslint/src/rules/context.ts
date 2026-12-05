import {
  createConfigLoader,
  createProjectLoader,
  type CssDocConfigFile,
  type ProjectLoader,
} from "@cssdoc/config";
import type { Rule } from "eslint";

/** Stores a one-based source line and column. */
type Position = { line: number; column: number };

/** Requires an ESLint report descriptor to include its message. */
type ReportDescriptor = Rule.ReportDescriptor & { message: string };

/** Describes the ESLint context fields used by the plugin rules. */
export interface RuleContext {
  options: readonly unknown[];
  cwd?: string;
  filename?: string;
  sourceCode: { text: string; getLocFromIndex: (index: number) => Position };
  report: (descriptor: ReportDescriptor) => void;
}

/** Narrows a non-null object to a string-keyed record. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Checks that a value provides source text and offset lookup. */
function isSourceCode(value: unknown): value is RuleContext["sourceCode"] {
  return (
    isRecord(value) && typeof value.text === "string" && typeof value.getLocFromIndex === "function"
  );
}

/** Validates an optional context property as a string. */
function isOptionalStringProperty(
  value: Record<string, unknown>,
  property: "cwd" | "filename",
): boolean {
  return value[property] === undefined || typeof value[property] === "string";
}

/** Checks that a value has the context shape required by the rules. */
function isRuleContext(value: unknown): value is RuleContext {
  if (!isRecord(value)) return false;
  return (
    Array.isArray(value.options) &&
    typeof value.report === "function" &&
    isSourceCode(value.sourceCode) &&
    isOptionalStringProperty(value, "cwd") &&
    isOptionalStringProperty(value, "filename")
  );
}

/** Validates and returns the rule context or throws a type error. */
export function ruleContext(value: unknown): RuleContext {
  if (!isRuleContext(value)) {
    throw new TypeError("cssdoc rules require a text source and report callback");
  }
  return value;
}

/** Loads and caches valid configs per source folder. */
export const loadDocConfig: (folder: string) => CssDocConfigFile = createConfigLoader();
/** Reuses parsed project sources and providers across files. */
export const loadProject: ProjectLoader = createProjectLoader();
