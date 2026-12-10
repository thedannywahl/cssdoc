# Set up linting

Check that the modifiers you expose in CSS have documentation, and catch references to CSS that
has changed.

| Your project uses…                  | Start with                              |
| ----------------------------------- | --------------------------------------- |
| No CSS linter                       | [cssdoc CLI](#run-a-check-with-the-cli) |
| Stylelint, or an oxlint/Vite+ setup | [Stylelint](#add-cssdoc-to-stylelint)   |
| ESLint with `@eslint/css`           | [ESLint](#add-cssdoc-to-eslint)         |

## Run a check with the CLI

Use `button.css` from [Getting started](/guide/getting-started):

```sh
npm install -D @cssdoc/cli@next
npx cssdoc lint button.css
```

Look for `undocumented-surface`. cssdoc found `button--quiet` in the CSS and couldn't find its
description. Add `@modifier button--quiet — Use for secondary actions.` to the doc comment, then
run the command again to clear the diagnostic.

For cross-file references, the CLI loads the nearest cssdoc config's `sources`. When `sources` is
omitted, it discovers CSS below that config, excluding generated directories and nested projects.
The ESLint and Stylelint adapters use the same project and overlay the current CSS text. A partial
embedded fragment or a file outside the selected sources has an incomplete reference scope, as does a
file without a config.

ESLint and Stylelint messages include a `[rule-id]` prefix for catalog diagnostics. Find that ID in
the [lint rule reference](/reference/project/lint) for the rule's description and default severity.

For scripts and CI, `cssdoc lint` requires at least one path or glob and doesn't prompt. Use
`--format pretty|json|github` to choose output, `--quiet` to omit warnings, `--max-warnings <n>`
to set a warning limit, and `--fix` for deterministic doc-scaffold fixes. Errors or an exceeded
warning limit produce a non-zero exit code. Globs honor the nearest Git root's `.gitignore`, but
not nested `.gitignore` files, and always exclude `node_modules`.

Run `cssdoc` without arguments in an interactive terminal for a guided lint flow. Run `cssdoc --help`
or `cssdoc lint --help` for command help. Generate shell completions with `cssdoc complete <shell>`;
supported shells are `zsh`, `bash`, `fish`, and `powershell`.

## Add cssdoc to Stylelint

Install `stylelint` and `@cssdoc/stylelint-plugin`:

```sh
npm install -D stylelint @cssdoc/stylelint-plugin@next
```

Add the plugin and rule to your Stylelint config.
For a fresh project, save this as `stylelint.config.mjs`:

```js [add-cssdoc-to-stylelint.mjs.txt]
export default {
  plugins: ["@cssdoc/stylelint-plugin"],
  rules: { "cssdoc/valid-doc-comments": true },
};
```

Run `npx stylelint button.css`. For Vue files or tagged templates, see
[embedded CSS lint setup](/reference/project/embedded-css-support#linting).

## Add cssdoc to ESLint

Install `eslint`, `@eslint/css`, and `@cssdoc/eslint-plugin`:

```sh
npm install -D eslint @eslint/css @cssdoc/eslint-plugin@next
```

Add the recommended config to your ESLint config, or save this as `eslint.config.mjs`:

```js
import cssdoc from "@cssdoc/eslint-plugin";

export default [...cssdoc.configs.recommended];
```

Run `npx eslint button.css`. To check the classes used in HTML or JSX, see
[consumer-side class checks](/reference/project/lint#class-usage).

The recommended preset maps cssdoc error and warning diagnostics to matching ESLint severities.
Set individual cssdoc rule severities in `cssdoc.json`. If you configure
`cssdoc/doc-errors` and `cssdoc/doc-warnings` manually, give both rules identical options.

### Require component docs

The optional ESLint-only `cssdoc/require-component-docs` rule reports component-like selectors that
lack a doc comment. Configure its `pattern` and `skipUtilities` options to match your naming scheme.

For a manual flat config, enable both severity rules on the CSS language:

```js [require-component-docs.mjs.txt]
import cssdoc from "@cssdoc/eslint-plugin";
import css from "@eslint/css";

export default [
  {
    files: ["**/*.css"],
    plugins: { css, cssdoc },
    language: "css/css",
    rules: {
      "cssdoc/doc-errors": "error",
      "cssdoc/doc-warnings": "warn",
    },
  },
];
```

To check JSX and HTML class usage with ESLint, install `@html-eslint/parser` for HTML and configure
the usage rule separately:

```js [require-component-docs-2.mjs.txt]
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

The usage rule loads the nearest cssdoc project and its providers. Without a governing config, it
doesn't report class-usage diagnostics. It leaves utility classes alone when no documented component
class is present.
The rule respects cssdoc's per-file rule settings, including `off`. ESLint assigns the severity
configured for `cssdoc/valid-class-usage` to all reports from that rule.

The JS/JSX usage rule also runs through oxlint's `jsPlugins` bridge. The HTML visitor and the CSS
doc-hygiene rules need ESLint or Stylelint instead.

```jsonc [require-component-docs-3.jsonc]
{
  "jsPlugins": [{ "name": "cssdoc", "specifier": "@cssdoc/eslint-plugin" }],
  "rules": { "cssdoc/valid-class-usage": "error" },
}
```

## Set rule severity

To require summaries, add this to `cssdoc.json` beside your stylesheet:

```json [set-rule-severity.json]
{
  "configVersion": 1,
  "rules": {
    "missing-summary": "error"
  }
}
```

Remove the description after `@component button` and rerun your linter to see the error.
See [lint settings](/reference/project/config#lint-rules) for per-file overrides and
[lint checks](/reference/project/lint) for rules and suppression directives.
