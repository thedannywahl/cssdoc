/**
 * `@cssdoc/eslint-plugin` — ESLint rules for CSS documentation.
 *
 * - `cssdoc/doc-errors` and `cssdoc/doc-warnings` check stylesheet and JavaScript-template
 *   doc-comment hygiene via `@cssdoc/lint-core`.
 * - `cssdoc/valid-class-usage` (on JS/JSX and HTML) checks that the classes consumers apply — including
 *   chained modifiers like `class="btn -color-secondary"` — match the documented CSS surface, via
 *   `@cssdoc/providers`. It uses the nearest configured CSSDoc project. In JSX it reads dynamic bindings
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
 *     rules: { "cssdoc/valid-class-usage": "warn" },
 *   },
 *   {
 *     files: ["**\/*.html"],
 *     languageOptions: { parser: html },
 *     plugins: { cssdoc },
 *     rules: { "cssdoc/valid-class-usage": "warn" },
 *   },
 * ];
 * ```
 *
 * @module \@cssdoc/eslint-plugin
 */
import css from "@eslint/css";
import type { Linter } from "eslint";

import packageMetadata from "../package.json" with { type: "json" };
import { validClassUsage } from "./rules/class-usage.ts";
import { requireComponentDocs } from "./rules/component-docs.ts";
import { validCustomProperties } from "./rules/custom-properties.ts";
import { docCommentsRule } from "./rules/doc-comments.ts";
import type { RuleModule } from "./rules/types.ts";

// Functions have `name` metadata, so callable presets also satisfy ESLint's config shape.
/** Describes a callable preset that creates ESLint flat configs. */
interface ConfigFactory {
  (): Linter.Config[];
  readonly name: string;
}

/** Describes the ESLint plugin metadata, rules, and presets. */
interface Plugin {
  meta: { name: string; version: string };
  rules: Record<string, RuleModule>;
  configs: Record<string, Linter.Config[] | ConfigFactory> & {
    recommended: Linter.Config[];
    embedded: ConfigFactory;
    classUsage: ConfigFactory;
    full: ConfigFactory;
  };
}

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
    embedded,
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

/** Doc-comment hygiene for JavaScript and TypeScript CSS templates. */
function embedded(): Linter.Config[] {
  return [
    {
      files: ["**/*.{js,jsx,ts,tsx}"],
      plugins: { cssdoc: plugin },
      rules: { "cssdoc/doc-errors": "error", "cssdoc/doc-warnings": "warn" },
    },
  ];
}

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
 *   ...cssdoc.configs.classUsage(),
 *   {
 *     files: ["**\/*.html"],
 *     languageOptions: { parser: html },
 *   },
 * ];
 * ```
 */
function classUsage(): Linter.Config[] {
  return [
    {
      files: ["**/*.{js,jsx,ts,tsx}"],
      plugins: { cssdoc: plugin },
      rules: { "cssdoc/valid-class-usage": "warn" },
    },
    {
      files: ["**/*.html"],
      plugins: { cssdoc: plugin },
      rules: { "cssdoc/valid-class-usage": "warn" },
    },
  ];
}

/**
 * Full preset: CSS and embedded doc-comment validation + class-usage checks.
 * Use for complete cssdoc coverage (authors + consumers).
 *
 * @example
 * ```js
 * // eslint.config.js
 * import cssdoc from "@cssdoc/eslint-plugin";
 *
 * export default [
 *   ...cssdoc.configs.full(),
 * ];
 * ```
 */
function full(): Linter.Config[] {
  return [
    ...plugin.configs.recommended,
    ...plugin.configs.embedded(),
    ...plugin.configs.classUsage(),
  ];
}

export default plugin;
