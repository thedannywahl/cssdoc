# API

cssdoc is a set of composable packages. Install the packages you need, or start with
[`@cssdoc/cssdoc`](/api/packages/@cssdoc/cssdoc/), which brings together the core, index, and providers.
Each package name links to its generated API, and each npm link goes to its install page.

## Model and providers

Parse CSS and doc comments into a model, configure the vocabulary, and query it through shared
providers.

| Package                                                 | What it does                                               | Install                                                |
| ------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------ |
| [`@cssdoc/cssdoc`](/api/packages/@cssdoc/cssdoc/)       | Re-exports the core, index, and providers.                 | [npm](https://www.npmjs.com/package/@cssdoc/cssdoc)    |
| [`@cssdoc/core`](/api/packages/@cssdoc/core/)           | Parses CSS documentation and provides the model.           | [npm](https://www.npmjs.com/package/@cssdoc/core)      |
| [`@cssdoc/spec`](/api/packages/@cssdoc/spec/)           | Defines the tag vocabulary and grammar.                    | [npm](https://www.npmjs.com/package/@cssdoc/spec)      |
| [`@cssdoc/regex`](/api/packages/@cssdoc/regex/)         | Provides shared CSS and cssdoc patterns.                   | [npm](https://www.npmjs.com/package/@cssdoc/regex)     |
| [`@cssdoc/rules`](/api/packages/@cssdoc/rules/)         | Catalogs diagnostic rules and their docs.                  | [npm](https://www.npmjs.com/package/@cssdoc/rules)     |
| [`@cssdoc/config`](/api/packages/@cssdoc/config/)       | Loads and resolves cssdoc configuration.                   | [npm](https://www.npmjs.com/package/@cssdoc/config)    |
| [`@cssdoc/index`](/api/packages/@cssdoc/index/)         | Indexes records, usages, and source spans.                 | [npm](https://www.npmjs.com/package/@cssdoc/index)     |
| [`@cssdoc/providers`](/api/packages/@cssdoc/providers/) | Supplies diagnostics, completions, hover, and definitions. | [npm](https://www.npmjs.com/package/@cssdoc/providers) |
| [`@cssdoc/lint-core`](/api/packages/@cssdoc/lint-core/) | Exposes author-side lint rules.                            | [npm](https://www.npmjs.com/package/@cssdoc/lint-core) |
| [`@cssdoc/embedded`](/api/packages/@cssdoc/embedded/)   | Extracts CSS from host languages.                          | [npm](https://www.npmjs.com/package/@cssdoc/embedded)  |
| [`@cssdoc/dialects`](/api/packages/@cssdoc/dialects/)   | Resolves parsers for CSS dialects.                         | [npm](https://www.npmjs.com/package/@cssdoc/dialects)  |

### Public entry points

These docs describe cssdoc 1.0, which requires Node.js 26 or later. Install packages from `@next`
and keep their installed versions aligned. `@next` is a moving channel, not an immutable version pin.

| Entry                          | Use                                                                         |
| ------------------------------ | --------------------------------------------------------------------------- |
| @cssdoc/core                   | CSS parsing and the model; full Markdown-aware comments                     |
| @cssdoc/core/lite              | Comment parsing in plain mode; no full stylesheet parser or Markdown engine |
| @cssdoc/core/prose             | Markdown-aware prose without a stylesheet parser                            |
| @cssdoc/core/schema            | Runtime model validators                                                    |
| @cssdoc/core/selectors         | Selector-only parser/normalization                                          |
| @cssdoc/config/migrate         | Migration APIs kept separate from config loading                            |
| @cssdoc/index/output           | Node-only output preflight and generated-page manifests                     |
| @cssdoc/providers/highlighting | Source-mapped comment/directive highlighting                                |
| @cssdoc/rules/docs             | Rule explanations, categories, and tested fixtures                          |

Lite shares a selector-only parser; it is not a full stylesheet parser. Browser consumers of
lite/embedded need RegExp.escape without a bundled polyfill. For behavioral contracts, use
[Reference](/reference/) and [model format](/reference/specification/model-format).

## Emitters

Turn the model into documentation.

| Package                                               | Output                        | Install                                               |
| ----------------------------------------------------- | ----------------------------- | ----------------------------------------------------- |
| [`@cssdoc/markdown`](/api/packages/@cssdoc/markdown/) | Markdown pages and a sidebar. | [npm](https://www.npmjs.com/package/@cssdoc/markdown) |
| [`@cssdoc/html`](/api/packages/@cssdoc/html/)         | Standalone HTML pages.        | [npm](https://www.npmjs.com/package/@cssdoc/html)     |
| [`@cssdoc/json`](/api/packages/@cssdoc/json/)         | JSON and JSON Schema.         | [npm](https://www.npmjs.com/package/@cssdoc/json)     |
| [`@cssdoc/llms`](/api/packages/@cssdoc/llms/)         | A token-efficient LLM digest. | [npm](https://www.npmjs.com/package/@cssdoc/llms)     |

## Standard formats

Export documentation in standard interchange formats.

| Package                                                                   | Output                            | Install                                                         |
| ------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------- |
| [`@cssdoc/cem`](/api/packages/@cssdoc/cem/)                               | A Custom Elements Manifest.       | [npm](https://www.npmjs.com/package/@cssdoc/cem)                |
| [`@cssdoc/dtcg`](/api/packages/@cssdoc/dtcg/)                             | W3C Design Tokens.                | [npm](https://www.npmjs.com/package/@cssdoc/dtcg)               |
| [`@cssdoc/vscode-custom-data`](/api/packages/@cssdoc/vscode-custom-data/) | VS Code CSS and HTML custom data. | [npm](https://www.npmjs.com/package/@cssdoc/vscode-custom-data) |

## Syntax highlighting

Highlight cssdoc and grammarkdown in editors and documentation. See the
[syntax highlighting guide](/guide/setup/syntax-highlighting) for integration examples.

| Package                                                                             | What it does                           | Install                                                              |
| ----------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| [`@cssdoc/codemirror`](/api/packages/@cssdoc/codemirror/)                           | Highlights cssdoc in CodeMirror.       | [npm](https://www.npmjs.com/package/@cssdoc/codemirror)              |
| [`@cssdoc/tmlanguage`](/api/packages/@cssdoc/tmlanguage/)                           | Provides cssdoc TextMate grammars.     | [npm](https://www.npmjs.com/package/@cssdoc/tmlanguage)              |
| [`@cssdoc/grammarkdown-codemirror`](/api/packages/@cssdoc/grammarkdown-codemirror/) | Highlights grammarkdown in CodeMirror. | [npm](https://www.npmjs.com/package/@cssdoc/grammarkdown-codemirror) |
| [`@cssdoc/grammarkdown-tmlanguage`](/api/packages/@cssdoc/grammarkdown-tmlanguage/) | Provides a grammarkdown grammar.       | [npm](https://www.npmjs.com/package/@cssdoc/grammarkdown-tmlanguage) |

## Integrations

Use the shared model and providers from command-line, lint, documentation, and editor tools.

| Package                                                               | What it does                                   | Install                                                       |
| --------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| [`@cssdoc/cli`](/api/packages/@cssdoc/cli/)                           | Lints CSS documentation from the command line. | [npm](https://www.npmjs.com/package/@cssdoc/cli)              |
| [`@cssdoc/eslint-plugin`](/api/packages/@cssdoc/eslint-plugin/)       | Checks doc comments and class usage in ESLint. | [npm](https://www.npmjs.com/package/@cssdoc/eslint-plugin)    |
| [`@cssdoc/stylelint-plugin`](/api/packages/@cssdoc/stylelint-plugin/) | Checks doc comments in Stylelint.              | [npm](https://www.npmjs.com/package/@cssdoc/stylelint-plugin) |
| [`@cssdoc/typedoc`](/api/packages/@cssdoc/typedoc/)                   | Emits CSS reference pages alongside TypeDoc.   | [npm](https://www.npmjs.com/package/@cssdoc/typedoc)          |
| [`@cssdoc/language-server`](/api/packages/@cssdoc/language-server/)   | Provides editor-agnostic language services.    | [npm](https://www.npmjs.com/package/@cssdoc/language-server)  |

The VS Code extension bundles the language server, so install it from the editor rather than npm:
[VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=cssdoc.cssdoc-vscode) or
[Open VSX](https://open-vsx.org/extension/cssdoc/cssdoc-vscode) for Cursor, VSCodium, Windsurf, and
other editors that don't use the Microsoft marketplace.
