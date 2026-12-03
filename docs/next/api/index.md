# API

cssdoc is a set of composable packages. Install the packages you need, or start with
[`@cssdoc/cssdoc`](/api/packages/@cssdoc/cssdoc/), which brings together the core, index, and providers.
For installation and packages without a generated API, see [Packages](/api/packages).

## Model and providers

Parse CSS and doc comments into a model, configure the vocabulary, and query it through shared
providers.

| Package                                                 | What it does                                               |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| [`@cssdoc/cssdoc`](/api/packages/@cssdoc/cssdoc/)       | Re-exports the core, index, and providers.                 |
| [`@cssdoc/core`](/api/packages/@cssdoc/core/)           | Parses CSS documentation and provides the model.           |
| [`@cssdoc/spec`](/api/packages/@cssdoc/spec/)           | Defines the tag vocabulary and grammar.                    |
| [`@cssdoc/regex`](/api/packages/packages/regex/src/)    | Provides shared CSS and cssdoc patterns.                   |
| [`@cssdoc/config`](/api/packages/@cssdoc/config/)       | Loads and resolves cssdoc configuration.                   |
| [`@cssdoc/index`](/api/packages/@cssdoc/index/)         | Indexes records, usages, and source spans.                 |
| [`@cssdoc/providers`](/api/packages/@cssdoc/providers/) | Supplies diagnostics, completions, hover, and definitions. |
| [`@cssdoc/lint-core`](/api/packages/@cssdoc/lint-core/) | Exposes author-side lint rules.                            |
| [`@cssdoc/embedded`](/api/packages/@cssdoc/embedded/)   | Extracts CSS from host languages.                          |
| [`@cssdoc/dialects`](/api/packages/@cssdoc/dialects/)   | Resolves parsers for CSS dialects.                         |

The `@cssdoc/core/lite` entry point shares most exports with `@cssdoc/core`, but omits
`parseCssDocs` and other exports that require the CSS parser. See its [source documentation](https://github.com/thedannywahl/cssdoc/blob/main/packages/core/src/lite.ts)
for import guidance.

## Emitters

Turn the model into documentation.

| Package                                               | Output                        |
| ----------------------------------------------------- | ----------------------------- |
| [`@cssdoc/markdown`](/api/packages/@cssdoc/markdown/) | Markdown pages and a sidebar. |
| [`@cssdoc/html`](/api/packages/@cssdoc/html/)         | Standalone HTML pages.        |
| [`@cssdoc/json`](/api/packages/@cssdoc/json/)         | JSON and JSON Schema.         |
| [`@cssdoc/llms`](/api/packages/@cssdoc/llms/)         | A token-efficient LLM digest. |

## Standard formats

Export documentation in standard interchange formats.

| Package                                                                   | Output                            |
| ------------------------------------------------------------------------- | --------------------------------- |
| [`@cssdoc/cem`](/api/packages/@cssdoc/cem/)                               | A Custom Elements Manifest.       |
| [`@cssdoc/dtcg`](/api/packages/@cssdoc/dtcg/)                             | W3C Design Tokens.                |
| [`@cssdoc/vscode-custom-data`](/api/packages/@cssdoc/vscode-custom-data/) | VS Code CSS and HTML custom data. |

## Syntax highlighting

Highlight cssdoc and grammarkdown in editors and documentation.

| Package                                                                             | What it does                           |
| ----------------------------------------------------------------------------------- | -------------------------------------- |
| [`@cssdoc/codemirror`](/api/packages/@cssdoc/codemirror/)                           | Highlights cssdoc in CodeMirror.       |
| [`@cssdoc/tmlanguage`](/api/packages/@cssdoc/tmlanguage/)                           | Provides cssdoc TextMate grammars.     |
| [`@cssdoc/grammarkdown-codemirror`](/api/packages/@cssdoc/grammarkdown-codemirror/) | Highlights grammarkdown in CodeMirror. |
| [`@cssdoc/grammarkdown-tmlanguage`](/api/packages/@cssdoc/grammarkdown-tmlanguage/) | Provides a grammarkdown grammar.       |

## Integrations

Use the shared model and providers from command-line, lint, documentation, and editor tools.

| Package                                                               | What it does                                   |
| --------------------------------------------------------------------- | ---------------------------------------------- |
| [`@cssdoc/cli`](/api/packages/@cssdoc/cli/)                           | Lints CSS documentation from the command line. |
| [`@cssdoc/eslint-plugin`](/api/packages/@cssdoc/eslint-plugin/)       | Checks doc comments and class usage in ESLint. |
| [`@cssdoc/stylelint-plugin`](/api/packages/@cssdoc/stylelint-plugin/) | Checks doc comments in Stylelint.              |
| [`@cssdoc/typedoc`](/api/packages/@cssdoc/typedoc/)                   | Emits CSS reference pages alongside TypeDoc.   |
| [`@cssdoc/language-server`](/api/packages/@cssdoc/language-server/)   | Provides editor-agnostic language services.    |
