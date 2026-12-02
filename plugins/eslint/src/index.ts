/**
 * `@cssdoc/eslint-plugin` — ESLint rules for CSS documentation.
 *
 * - `cssdoc/doc-errors` and `cssdoc/doc-warnings` (on the `@eslint/css` language) check the
 *   stylesheet's own doc-comment hygiene via `@cssdoc/lint-core`.
 * - `cssdoc/valid-class-usage` (on JS/JSX and HTML) checks that the classes consumers apply — including
 *   chained modifiers like `class="btn -color-secondary"` — match the documented CSS surface, via
 *   `@cssdoc/providers`. Point it at your CSS with the `css` option. In JSX it reads dynamic bindings
 *   best-effort (string/template literals in `className={…}`, arrays, and quoted object keys), the same
 *   forms the editor checks.
 *
 * @example
 * ```js
 * // eslint.config.js
 * import cssdoc from "@cssdoc/eslint-plugin";
 * import html from "@html-eslint/parser";
 *
 * export default [
 *   ...cssdoc.configs.recommended, // .css doc hygiene
 *   {
 *     files: ["**\/*.jsx", "**\/*.tsx"],
 *     languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
 *     plugins: { cssdoc },
 *     rules: { "cssdoc/valid-class-usage": ["warn", { css: ["dist/components.css"] }] },
 *   },
 *   {
 *     files: ["**\/*.html"],
 *     languageOptions: { parser: html },
 *     plugins: { cssdoc },
 *     rules: { "cssdoc/valid-class-usage": ["warn", { css: ["dist/components.css"] }] },
 *   },
 * ];
 * ```
 *
 * @module \@cssdoc/eslint-plugin
 */
import { readFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";

import type { CssDocConfigFile } from "@cssdoc/config";
import { createConfigLoader, createProjectLoader, projectLintContext } from "@cssdoc/config";
import type { ModifierConventionInput } from "@cssdoc/core";
import { scanClassUsages } from "@cssdoc/embedded";
import { type CssDocIndex, createIndex } from "@cssdoc/index";
import {
  type NamingRules,
  type RuleName,
  type RuleSeveritiesByTag,
  lintCssDocs,
  lintOptionsForFile,
} from "@cssdoc/lint-core";
import { type RuleSeverity, checkClassUsage } from "@cssdoc/providers";
import { type NamedRegExp, WHITESPACE_RUN, CSSDOC_CUSTOM_PROPERTY_TAG_NAME } from "@cssdoc/regex";
import css from "@eslint/css";
import type { JSSyntaxElement, Linter, Rule } from "eslint";

import packageMetadata from "../package.json" with { type: "json" };
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";

/** Stores a one-based source line and column. */
type Position = { line: number; column: number };
/** Matches complete JSDoc-style comments in CSS source. */
const DOC_COMMENT = /\/\*\*[\s\S]*?\*\//;
/** Reuses the shared whitespace pattern for splitting class tokens. */
const CLASS_WHITESPACE = WHITESPACE_RUN;
/** Matches component names that start with an uppercase letter. */
const DEFAULT_COMPONENT_NAME = /^[A-Z]/;
/** Splits component names at punctuation or uppercase boundaries. */
const COMPONENT_NAME_SEPARATOR = /[-:]|(?=[A-Z])/;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures syntax descriptors from CSS property registrations. */
const PROPERTY_SYNTAX =
  /^@property\s+--[\w-]+\s*\{[\s\S]*?syntax:\s*"(?<syntax>[^"]+)"[\s\S]*?\}/gm as NamedRegExp<
    LocalCaptureNames["index.PROPERTY_SYNTAX"]
  >;
/** Recognizes common CSS color values and var() references. */
const COLOR_VALUE = /(?<value>#[0-9a-f]{3,8}|rgb|hsl|var)/i as NamedRegExp<
  LocalCaptureNames["index.COLOR_VALUE"]
>;
/** Recognizes common CSS lengths and var() references. */
const LENGTH_VALUE = /^\d+(?<decimal>\.\d+)?(?<unit>px|em|rem|%|vh|vw)$|var\(/ as NamedRegExp<
  LocalCaptureNames["index.LENGTH_VALUE"]
>;
/** Recognizes numeric values and var() references. */
const NUMBER_VALUE = /^\d+(?<decimal>\.\d+)?$|var\(/ as NamedRegExp<
  LocalCaptureNames["index.NUMBER_VALUE"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Requires an ESLint report descriptor to include its message. */
type ReportDescriptor = Rule.ReportDescriptor & { message: string };

/** Describes the ESLint context fields used by the plugin rules. */
interface RuleContext {
  options: readonly unknown[];
  cwd?: string;
  filename?: string;
  sourceCode: { text: string; getLocFromIndex: (index: number) => Position };
  report: (descriptor: ReportDescriptor) => void;
}

/** Narrows a non-null object to a string-keyed record. */
function isRecord(value: unknown): value is Record<string, unknown> {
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
function ruleContext(value: unknown): RuleContext {
  if (!isRuleContext(value)) {
    throw new TypeError("cssdoc rules require a text source and report callback");
  }
  return value;
}

/** Loads and caches valid configs per source folder. */
const loadDocConfig = createConfigLoader();
/** Reuses parsed project sources and providers across files. */
const loadProject = createProjectLoader();

/** Describes the metadata and visitor factory for a plugin rule. */
interface RuleModule {
  meta: {
    type: "problem" | "suggestion";
    docs: { description: string };
    schema: Extract<NonNullable<NonNullable<Rule.RuleModule["meta"]>["schema"]>, unknown[]>;
  };
  create: (context: unknown) => Record<string, (node: JSSyntaxElement) => void>;
}

// Functions have `name` metadata, so callable presets also satisfy ESLint's config shape.
/** Describes a callable preset that creates ESLint flat configs. */
interface ConfigFactory {
  (options?: { css?: string[] }): Linter.Config[];
  readonly name: string;
}

/** Describes the ESLint plugin metadata, rules, and presets. */
interface Plugin {
  meta: { name: string; version: string };
  rules: Record<string, RuleModule>;
  configs: Record<string, Linter.Config[] | ConfigFactory> & {
    recommended: Linter.Config[];
    classUsage: ConfigFactory;
    full: ConfigFactory;
  };
}

// ── CSS documentation diagnostics (author-side, @eslint/css) ─────────────────────────────────────

/** Holds configuration for author-side doc-comment validation. */
interface DocCommentsOptions {
  rules?: Partial<Record<RuleName, RuleSeverity | boolean>>;
  ruleSeveritiesByTag?: RuleSeveritiesByTag;
  modifierConvention?: ModifierConventionInput;
  naming?: NamingRules;
  structureIgnore?: string[];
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
): ReturnType<typeof lintCssDocs> {
  const optionsKey = docOptionsKey(options);
  let cached = docLintCache.get(context.sourceCode);
  if (cached && cached.optionsKey !== optionsKey) {
    docLintCache.delete(context.sourceCode);
    throw new Error("cssdoc/doc-errors and cssdoc/doc-warnings must use identical options.");
  }
  if (!cached) {
    const file = context.filename;
    const completeSource = file !== undefined && extname(file).toLowerCase() === ".css";
    const project = configFile.fileNotFound
      ? undefined
      : loadProject(
          configFile,
          completeSource ? new Map([[resolve(file), context.sourceCode.text]]) : undefined,
        );
    if (project && project.messages.length > 0) throw new Error(project.messages.join("\n"));
    cached = {
      optionsKey,
      violations: lintCssDocs(
        context.sourceCode.text,
        lintOptionsForFile(configFile, context.filename, {
          ...options,
          ...(project
            ? projectLintContext(project, configFile, file, completeSource)
            : { referenceScopeComplete: false }),
        }),
      ),
    };
    docLintCache.set(context.sourceCode, cached);
  }
  return cached.violations;
}

/** Reports one diagnostic, converting PostCSS's one-based columns to ESLint's zero-based columns. */
function reportDocViolation(
  context: RuleContext,
  violation: ReturnType<typeof lintCssDocs>[number],
): void {
  const loc = violation.span
    ? {
        start: { line: violation.span.start.line, column: violation.span.start.column - 1 },
        end: { line: violation.span.end.line, column: violation.span.end.column - 1 },
      }
    : { line: violation.line, column: 0 };
  context.report({ loc, message: `[${violation.rule}] ${violation.message}` });
}

/** Creates an authoring rule for one resolved cssdoc severity. */
function docCommentsRule(severity: "error" | "warning"): RuleModule {
  return {
    meta: {
      type: "problem",
      docs: { description: `Report CSS documentation ${severity} diagnostics.` },
      schema: [
        {
          type: "object",
          properties: {
            rules: { type: "object" },
            ruleSeveritiesByTag: { type: "object" },
            modifierConvention: { type: ["string", "object"] },
            naming: { type: "object" },
            structureIgnore: { type: "array", items: { type: "string" } },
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
      return {
        StyleSheet(): void {
          for (const violation of docViolations(context, configFile, options)) {
            if (violation.severity === severity) reportDocViolation(context, violation);
          }
        },
        "StyleSheet:exit"(): void {
          docLintCache.delete(context.sourceCode);
        },
      };
    },
  };
}

// ── cssdoc/valid-class-usage (consumer-side, JSX + HTML) ──────────────────────────────────────────

/** Holds CSS paths and modifier convention for usage validation. */
interface ClassUsageOptions {
  css?: string[];
  modifierConvention?: ModifierConventionInput;
}

/** Indexes are scoped to the loaded configuration as well as the CSS set and convention. */
const indexCache = new WeakMap<CssDocConfigFile, Map<string, CssDocIndex>>();

/** Builds or reuses the documented CSS index for resolved stylesheet paths. */
function indexFor(
  cssPaths: string[],
  cwd: string,
  config: CssDocConfigFile,
  modifierConvention?: ModifierConventionInput,
): CssDocIndex {
  const resolved = cssPaths.map((p) => resolve(cwd, p)).toSorted();
  const key = `${JSON.stringify(modifierConvention ?? null)}|${resolved.join("|")}`;
  let scoped = indexCache.get(config);
  if (!scoped) {
    scoped = new Map();
    indexCache.set(config, scoped);
  }
  let index = scoped.get(key);
  if (!index) {
    const source = resolved.map((p) => readFileSync(p, "utf8")).join("\n");
    index = createIndex(source, {
      configuration: config.toConfiguration(),
      modifierConvention,
    });
    scoped.set(key, index);
  }
  return index;
}

/** Stores a class-usage diagnostic and its source offsets. */
interface ClassUsageLocation {
  start: number;
  end: number;
  message: string;
}

/** Collects class-usage diagnostics from an embedded source document. */
function classUsageDiagnosticsForSource(source: string, index: CssDocIndex): ClassUsageLocation[] {
  return scanClassUsages(source).flatMap((site) => classUsageDiagnosticsForSite(site, index));
}

/** Checks all class tokens at one component usage site. */
function classUsageDiagnosticsForSite(
  site: ReturnType<typeof scanClassUsages>[number],
  index: CssDocIndex,
): ClassUsageLocation[] {
  const baseToken = site.tokens.find((token) => index.componentForClass(token.token));
  if (!baseToken) return [];
  const tokens = site.tokens.map((token) => token.token);
  // The base usage checks `@element` constraints against the host tag.
  const locations = diagnosticsForToken(
    baseToken,
    baseToken.token,
    baseToken.token,
    tokens,
    site.elementName,
    index,
  );
  for (const token of site.tokens) {
    if (index.matcher.usageKind(token.token, baseToken.token) === undefined) continue;
    locations.push(
      ...diagnosticsForToken(token, baseToken.token, token.token, tokens, site.elementName, index),
    );
  }
  return locations;
}

/** Checks one class token and maps provider diagnostics to source offsets. */
function diagnosticsForToken(
  location: { start: number; end: number },
  base: string,
  token: string,
  tokens: string[],
  elementName: string | undefined,
  index: CssDocIndex,
): ClassUsageLocation[] {
  return checkClassUsage([{ base, tokens, token, elementName }], index).map((diagnostic) => ({
    start: location.start,
    end: location.end,
    message: `[${diagnostic.rule}] ${diagnostic.message}`,
  }));
}

/** Describes the JSX attribute fields read by class-usage analysis. */
interface JsxAttribute extends JSSyntaxElement {
  name?: { name?: string };
  value?: JSSyntaxElement & { value?: unknown };
}

/** Describes the JSX opening-element fields read by class-usage analysis. */
interface JsxOpeningElement extends JSSyntaxElement {
  name?: { name?: string };
  attributes?: JsxAttribute[];
}

/** Returns a normalized JSX element name when available. */
function jsxTagName(node: JsxOpeningElement): string | undefined {
  const raw = node.name?.name;
  return typeof raw === "string" ? raw.toLowerCase() : undefined;
}

/** The string literal value of a JSX attribute, if it is one. */
function jsxLiteral(attr: JsxAttribute): string | undefined {
  return attr.value?.type === "Literal" && typeof attr.value.value === "string"
    ? attr.value.value
    : undefined;
}

/** Pairs a JSX syntax node with a class-usage message. */
interface JsxUsageDiagnostic {
  node: JSSyntaxElement;
  message: string;
}

/** Extracts static class and className tokens from JSX attributes. */
function jsxClassTokens(attributes: JsxAttribute[]): string[] {
  return attributes
    .filter((attribute) => attribute.name?.name === "class" || attribute.name?.name === "className")
    .flatMap((attribute) => (jsxLiteral(attribute) ?? "").split(CLASS_WHITESPACE).filter(Boolean));
}

/** Checks the component base class against element constraints. */
function jsxBaseUsageDiagnostics(
  node: JSSyntaxElement,
  base: string,
  tokens: string[],
  elementName: string | undefined,
  index: CssDocIndex,
): JsxUsageDiagnostic[] {
  return checkClassUsage([{ base, tokens, token: base, elementName }], index).map((diagnostic) => ({
    node,
    message: `[${diagnostic.rule}] ${diagnostic.message}`,
  }));
}

/** Checks modifier-like values in static non-class JSX attributes. */
function jsxAttributeUsageDiagnostics(
  attributes: JsxAttribute[],
  base: string,
  tokens: string[],
  elementName: string | undefined,
  index: CssDocIndex,
): JsxUsageDiagnostic[] {
  const diagnostics: JsxUsageDiagnostic[] = [];
  for (const attribute of attributes) {
    const name = attribute.name?.name;
    const value = jsxLiteral(attribute);
    if (!name || name === "class" || name === "className" || value === undefined) continue;
    const token = `${name}="${value}"`;
    if (!index.matcher.looksLikeUsage(token, base)) continue;
    diagnostics.push(
      ...checkClassUsage([{ base, tokens, token, elementName }], index).map((diagnostic) => ({
        node: attribute.value ?? attribute,
        message: `[${diagnostic.rule}] ${diagnostic.message}`,
      })),
    );
  }
  return diagnostics;
}

/** Collects component and attribute diagnostics for one JSX element. */
function jsxElementUsageDiagnostics(
  node: JsxOpeningElement,
  index: CssDocIndex,
): JsxUsageDiagnostic[] {
  const attributes = node.attributes ?? [];
  const tokens = jsxClassTokens(attributes);
  const base = tokens.find((token) => index.componentForClass(token));
  if (!base) return [];
  const elementName = jsxTagName(node);
  // The base usage checks `@element` constraints against the host tag.
  return [
    ...jsxBaseUsageDiagnostics(node, base, tokens, elementName, index),
    ...jsxAttributeUsageDiagnostics(attributes, base, tokens, elementName, index),
  ];
}

/** Validates consumer class usage in JSX, JavaScript, and HTML. */
const validClassUsage: RuleModule = {
  meta: {
    type: "problem",
    docs: { description: "Check that applied CSS classes/modifiers match the documented surface." },
    schema: [
      {
        type: "object",
        properties: {
          css: { type: "array", items: { type: "string" } },
          modifierConvention: { type: ["string", "object"] },
        },
        required: ["css"],
        additionalProperties: false,
      },
    ],
  },
  create(rawContext): Record<string, (node: JSSyntaxElement) => void> {
    const context = ruleContext(rawContext);
    const options = (context.options[0] ?? {}) as ClassUsageOptions;
    if (!options.css?.length) return {};
    const config = loadDocConfig(dirname(context.filename ?? context.cwd ?? process.cwd()));
    const index = indexFor(
      options.css,
      context.cwd ?? process.cwd(),
      config,
      options.modifierConvention,
    );
    const isAttribute = index.matcher.convention.structure === "attribute";

    // Attribute conventions (e.g. CUBE `data-variant="ghost"`): inspect JSX element attributes.
    if (isAttribute) {
      return {
        JSXOpeningElement(node: JsxOpeningElement): void {
          for (const diagnostic of jsxElementUsageDiagnostics(node, index)) {
            context.report({ node: diagnostic.node, message: diagnostic.message });
          }
        },
      };
    }

    const reportSourceDiagnostics = (): void => {
      const sc = context.sourceCode;
      for (const d of classUsageDiagnosticsForSource(sc.text, index)) {
        context.report({
          loc: { start: sc.getLocFromIndex(d.start), end: sc.getLocFromIndex(d.end) },
          message: d.message,
        });
      }
    };
    return {
      // JSX (class conventions): scan the whole source so both static `className="…"` and dynamic
      // bindings — `:class`, `class:name`, `className={\`…\`}`, arrays, quoted object keys — are read,
      // matching the language server (`scanClassUsages`). `Program` fires for JS/JSX, not HTML.
      Program: reportSourceDiagnostics,
      // HTML (@html-eslint): class usage scans run on the document source (static classes only), and
      // now include host tag context for `@element` checks.
      Document: reportSourceDiagnostics,
    };
  },
};

/** Extracts a string selector from an ESLint CSS rule node. */
function ruleSelector(node: JSSyntaxElement): string | undefined {
  const selector = "selector" in node ? node.selector : undefined;
  return isRecord(selector) && typeof selector.value === "string" ? selector.value : undefined;
}

/** Extracts a component-like name from a class selector. */
function componentNameForSelector(selector: string, pattern: RegExp): string | undefined {
  if (!selector.startsWith(".")) return undefined;
  const name = selector.slice(1).split(COMPONENT_NAME_SEPARATOR)[0] ?? "";
  return pattern.test(name) ? name : undefined;
}

/** Reads the comment text immediately before a CSS rule. */
function ruleDocComment(node: JSSyntaxElement): string {
  const raws = "raws" in node ? node.raws : undefined;
  return isRecord(raws) && typeof raws.between === "string" ? raws.between : "";
}

/** Checks whether a rule has a doc comment or an allowed utility marker. */
function isRuleDocumented(docComment: string, skipUtilities: boolean): boolean {
  return (
    DOC_COMMENT.exec(docComment) !== null || (skipUtilities && docComment.includes("@utility"))
  );
}

/** Returns a declaration name when it is a CSS custom property. */
function customPropertyName(node: JSSyntaxElement): string | undefined {
  const name = "property" in node && typeof node.property === "string" ? node.property : undefined;
  return name?.startsWith("--") ? name : undefined;
}

/** Finds the documented syntax for a custom property in the source. */
function declaredPropertySyntax(source: string, propertyName: string): string | undefined {
  const definitions = new Map<string, string>();
  for (const match of source.matchAll(PROPERTY_SYNTAX)) {
    const name = match[0].slice("@property".length).match(CSSDOC_CUSTOM_PROPERTY_TAG_NAME)?.[0];
    const syntax = match.groups?.syntax;
    if (name && syntax) definitions.set(name, syntax);
  }
  return definitions.get(propertyName);
}

/** Reads a string value from a CSS declaration node. */
function customPropertyValue(node: JSSyntaxElement): string {
  return "value" in node && typeof node.value === "string" ? node.value : "";
}

/** Validates a custom-property value against supported syntax categories. */
function customPropertyError(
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

// ── cssdoc/require-component-docs (author-side, @eslint/css) ──────────────────────────────────────

/**
 * Detects CSS rules that look like components (match naming conventions) but lack documentation.
 * Helps ensure all major components have at least a `@component` doc comment.
 */
const requireComponentDocs: RuleModule = {
  meta: {
    type: "suggestion",
    docs: { description: "Require @component documentation for component-like selectors." },
    schema: [
      {
        type: "object",
        properties: {
          pattern: {
            type: "string",
            description: `RegExp pattern for component names (default: ${DEFAULT_COMPONENT_NAME.source})`,
          },
          skipUtilities: {
            type: "boolean",
            description: "Skip rules marked with @utility (default: true)",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  create(rawContext) {
    const context = ruleContext(rawContext);
    const options = (context.options[0] ?? {}) as { pattern?: string; skipUtilities?: boolean };
    const pattern =
      options.pattern === null || options.pattern === undefined
        ? DEFAULT_COMPONENT_NAME
        : new RegExp(options.pattern);
    const skipUtilities = options.skipUtilities !== false;

    return {
      Rule(node: JSSyntaxElement): void {
        const selector = ruleSelector(node);
        if (selector === undefined) return;
        const baseName = componentNameForSelector(selector, pattern);
        if (baseName === undefined) return;
        if (isRuleDocumented(ruleDocComment(node), skipUtilities)) return;

        context.report({
          node,
          message: `Component \`.${baseName}\` should have a @component doc comment.`,
        });
      },
    };
  },
};

// ── cssdoc/valid-custom-properties (author-side, @eslint/css) ────────────────────────────────────

/**
 * Validates custom property usage against documented syntax and constraints.
 * Ensures CSS custom properties follow declared @property or @cssproperty specifications.
 */
const validCustomProperties: RuleModule = {
  meta: {
    type: "problem",
    docs: { description: "Validate custom property usage against documented syntax." },
    schema: [],
  },
  create(rawContext) {
    const context = ruleContext(rawContext);
    // Load doc configuration to infer defaults for custom properties
    loadDocConfig(dirname(context.filename ?? process.cwd()));

    return {
      Declaration(node: JSSyntaxElement): void {
        const propertyName = customPropertyName(node);
        if (!propertyName) return;
        const syntax = declaredPropertySyntax(context.sourceCode.text, propertyName);
        if (!syntax) return;
        const message = customPropertyError(propertyName, syntax, customPropertyValue(node));
        if (message) context.report({ node, message });
      },
    };
  },
};

/** ESLint plugin exposing cssdoc rules and reusable configurations. */
const plugin: Plugin = {
  meta: { name: packageMetadata.name, version: packageMetadata.version },
  rules: {
    "doc-errors": docCommentsRule("error"),
    "doc-warnings": docCommentsRule("warning"),
    "valid-class-usage": validClassUsage,
    "require-component-docs": requireComponentDocs,
    "valid-custom-properties": validCustomProperties,
  },
  configs: {
    recommended: [],
    classUsage,
    full,
  },
};

/** Stores the recommended rule set from the CSS language plugin. */
const cssRecommendedRules = css.configs.recommended.rules;

/** A flat-config array that lints `**\/*.css` with the CSS language and enables doc-comment hygiene. */
plugin.configs.recommended = [
  {
    files: ["**/*.css"],
    plugins: { css, cssdoc: plugin },
    language: "css/css",
    rules: {
      "cssdoc/doc-errors": "error",
      "cssdoc/doc-warnings": "warn",
      // Extend @eslint/css recommended rules
      ...cssRecommendedRules,
    },
  },
];

/**
 * Class-usage config: validates consumer-side class applications in JS/TS/JSX/HTML.
 * Use in addition to other configs to lint component class usage.
 *
 * @example
 * ```js
 * // eslint.config.js
 * import cssdoc from "@cssdoc/eslint-plugin";
 * import html from "@html-eslint/parser";
 *
 * export default [
 *   ...cssdoc.configs.recommended,
 *   ...cssdoc.configs.classUsage({ css: ["dist/components.css"] }),
 *   {
 *     files: ["**\/*.html"],
 *     languageOptions: { parser: html },
 *   },
 * ];
 * ```
 */
function classUsage(options?: { css?: string[] }): Linter.Config[] {
  return [
    {
      files: ["**/*.{js,jsx,ts,tsx}"],
      plugins: { cssdoc: plugin },
      rules: { "cssdoc/valid-class-usage": ["warn", options] },
    },
    {
      files: ["**/*.html"],
      plugins: { cssdoc: plugin },
      rules: { "cssdoc/valid-class-usage": ["warn", options] },
    },
  ];
}

/**
 * Full preset: recommended doc-comment validation + class-usage checks.
 * Use for complete cssdoc coverage (authors + consumers).
 *
 * @example
 * ```js
 * // eslint.config.js
 * import cssdoc from "@cssdoc/eslint-plugin";
 *
 * export default [
 *   ...cssdoc.configs.full({ css: ["dist/components.css"] }),
 * ];
 * ```
 */
function full(options?: { css?: string[] }): Linter.Config[] {
  return [...plugin.configs.recommended, ...plugin.configs.classUsage(options)];
}

export default plugin;
