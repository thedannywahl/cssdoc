# @cssdoc/eslint-plugin

An [ESLint](https://eslint.org) plugin for CSS documentation, powered by the shared cssdoc language
core:

- **`cssdoc/doc-errors` and `cssdoc/doc-warnings`** — on the [`@eslint/css`](https://github.com/eslint/css) language,
  checks the stylesheet's own doc-comment hygiene (via [`@cssdoc/lint-core`](../../packages/lint-core)).
- **`cssdoc/valid-class-usage`** — on JS/JSX and HTML, checks that the classes consumers apply — including
  chained modifiers like `class="btn -color-secondary"` — match the documented CSS surface (via
  [`@cssdoc/providers`](../../packages/providers)). Flags unknown and deprecated modifiers.

## Install

```sh
npm i -D @cssdoc/eslint-plugin eslint @eslint/css
# for the class-usage rule on HTML:
npm i -D @html-eslint/parser
```

## Setup

```js
// eslint.config.js
import cssdoc from "@cssdoc/eslint-plugin";

export default [
  // Lints **/*.css with the CSS language and enables both cssdoc severity rules.
  ...cssdoc.configs.recommended,
];
```

Or wire it manually:

```js
import cssdoc from "@cssdoc/eslint-plugin";
import css from "@eslint/css";

export default [
  {
    files: ["**/*.css"],
    plugins: { css, cssdoc },
    language: "css/css",
    rules: {
      "cssdoc/doc-errors": ["error", { rules: { "missing-summary": false } }],
      "cssdoc/doc-warnings": ["warn", { rules: { "missing-summary": false } }],
    },
  },
];
```

The two rules report [`@cssdoc/lint-core`](../../packages/lint-core#rules) violations at their
configured cssdoc severities and share one lint pass. Give them identical host options; configure
rule selection and severity in `cssdoc.json`. The `recommended` preset also includes
`@eslint/css`'s recommended rules at their upstream severities. The former `strict` and `relaxed`
presets were removed: use `recommended` and set your chosen severities in `cssdoc.json`.

## Checking class usage (JSX + HTML)

`valid-class-usage` loads the nearest `cssdoc.json` project, including its configured sources and
providers. It resolves the base component class among an element's tokens, then validates each
modifier against that component:

```js
// eslint.config.js
import cssdoc from "@cssdoc/eslint-plugin";
import html from "@html-eslint/parser";

export default [
  {
    files: ["**/*.jsx", "**/*.tsx"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { cssdoc },
    rules: { "cssdoc/valid-class-usage": "warn" },
  },
  {
    files: ["**/*.html"],
    languageOptions: { parser: html },
    plugins: { cssdoc },
    rules: { "cssdoc/valid-class-usage": "warn" },
  },
];
```

A `-modifier` on an element with no documented component among its classes is left alone, so unrelated
utility classes never trip the rule.
The project configuration supplies the tag vocabulary and modifier convention. Without a governing
configuration, the rule doesn't report class usage diagnostics.

## Running under oxlint

`cssdoc/valid-class-usage`'s JS/JSX half loads unchanged through
[oxlint's `jsPlugins` bridge](https://oxc.rs/docs/guide/usage/linter/js-plugins.html) — it's plain
ESTree work with no custom parser or type information, and `cssdoc` isn't a reserved oxlint plugin
name, so no alias is required:

```jsonc
// .oxlintrc.json
{
  "jsPlugins": [{ "name": "cssdoc", "specifier": "@cssdoc/eslint-plugin" }],
  "rules": {
    "cssdoc/valid-class-usage": "error",
  },
}
```

Two things to know:

- **The HTML half doesn't run under oxlint.** oxlint has no HTML language, so `Document()` (the
  `@html-eslint/parser` visitor `valid-class-usage` uses for `.html` files) never fires. Check HTML
  usage with `@cssdoc/eslint-plugin` under ESLint itself, or with the editor extension.
- **Keep doc comments in project sources.** Default discovery uses authored CSS. If `sources` points
  at a compiled bundle instead, ensure the build preserves doc comments.

The CSS doc-hygiene rules can't run under oxlint
at all; see [the linting guide](https://cssdoc.dev/guide/linting) for why, and for the equivalent
Stylelint path.

## License

MIT
