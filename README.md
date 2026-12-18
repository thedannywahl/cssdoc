# @cssdoc

![cssdoc: A documentation toolchain for plain CSS — TSDoc, for CSS.](https://cssdoc.dev/og.png)

A framework-agnostic documentation toolchain for plain CSS — TSDoc, for CSS. Parse a doc-comment
grammar plus the CSS AST into a serializable model, then emit whatever you like on top — the way the
`@microsoft/tsdoc` family and TypeDoc split a parser, a config loader, and a set of emitters/plugins.

## Get started

- [Read the guides and reference](https://cssdoc.dev).
- Start a programmatic integration with
  [`@cssdoc/cssdoc`](https://www.npmjs.com/package/@cssdoc/cssdoc), or choose a focused package below.
- Install the editor extension from
  [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=cssdoc.cssdoc-vscode)
  or [Open VSX](https://open-vsx.org/extension/cssdoc/cssdoc-vscode).

## Packages

Three tiers — a model, host-agnostic providers over it, and thin adapters — mirroring how TypeScript
and the CSS/HTML language services share one core.

### Model & config

| Package                                               | Path                       | What it is                                                                                  |
| ----------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------- |
| [`@cssdoc/spec`](packages/spec)                       | `packages/spec`            | The canonical tag vocabulary and formal grammar shared by parsers and editor grammars.      |
| [`@cssdoc/core`](packages/core)                       | `packages/core`            | Parses doc comments and the CSS AST into the serializable model.                            |
| [`@cssdoc/cssdoc`](packages/cssdoc)                   | `packages/cssdoc`          | Umbrella API re-exporting core, index, and providers.                                       |
| [`@cssdoc/dialects`](packages/dialects)               | `packages/dialects`        | PostCSS parser selection for SCSS and Less.                                                 |
| [`@cssdoc/embedded`](packages/embedded)               | `packages/embedded`        | Extracts source-mapped CSS from supported host languages.                                   |
| [`@cssdoc/embedded-estree`](packages/embedded-estree) | `packages/embedded-estree` | Resolves supported interpolations from a caller-supplied ESTree program.                    |
| [`@cssdoc/regex`](packages/regex)                     | `packages/regex`           | Shared CSS and cssdoc regex patterns and character primitives.                              |
| [`@cssdoc/rules`](packages/rules)                     | `packages/rules`           | The shared diagnostic rule catalog and reference documentation.                             |
| [`@cssdoc/config`](packages/config)                   | `packages/config`          | Loads a `cssdoc.json` config file (custom tags, `extends`). Like `@microsoft/tsdoc-config`. |
| [`@cssdoc/index`](packages/index)                     | `packages/index`           | A queryable semantic index over the model, plus the `Usage` abstraction and source spans.   |
| [`@cssdoc/providers`](packages/providers)             | `packages/providers`       | Host-agnostic aspect providers: diagnostics, completions, hover, and definitions.           |
| [`@cssdoc/lint-core`](packages/lint-core)             | `packages/lint-core`       | Author-side doc-hygiene rules, as a façade over the providers.                              |

### Emitters

| Package                                 | Path                | What it is                                                   |
| --------------------------------------- | ------------------- | ------------------------------------------------------------ |
| [`@cssdoc/markdown`](emitters/markdown) | `emitters/markdown` | Markdown pages + a sidebar (typedoc-vitepress-compatible).   |
| [`@cssdoc/html`](emitters/html)         | `emitters/html`     | Standalone, self-contained HTML pages + an index.            |
| [`@cssdoc/json`](emitters/json)         | `emitters/json`     | Structured JSON output + the model's JSON Schema.            |
| [`@cssdoc/llms`](emitters/llms)         | `emitters/llms`     | An `llms.txt`-style, token-efficient digest for LLM context. |

### Generators (standard interchange)

| Package                                                       | Path                            | What it is                                                             |
| ------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------- |
| [`@cssdoc/vscode-custom-data`](generators/vscode-custom-data) | `generators/vscode-custom-data` | VS Code `css`/`html` custom data for built-in editor completions.      |
| [`@cssdoc/cem`](generators/cem)                               | `generators/cem`                | A Custom Elements Manifest (`cssProperties`, `cssParts`, `cssStates`). |
| [`@cssdoc/dtcg`](generators/dtcg)                             | `generators/dtcg`               | Custom properties as W3C Design Tokens (DTCG).                         |

### Integrations

| Package                                              | Path                      | What it is                                                                              |
| ---------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------- |
| [`@cssdoc/typedoc`](plugins/typedoc)                 | `plugins/typedoc`         | TypeDoc plugin: emits CSS reference pages alongside a TS API-docs build.                |
| [`@cssdoc/stylelint-plugin`](plugins/stylelint)      | `plugins/stylelint`       | Stylelint adapter for CSS doc-comment hygiene.                                          |
| [`@cssdoc/eslint-plugin`](plugins/eslint)            | `plugins/eslint`          | CSS documentation and JSX/HTML class checks for ESLint; JSX checks also support Oxlint. |
| [`@cssdoc/cli`](packages/cli)                        | `packages/cli`            | A host-agnostic `cssdoc lint` command — no ESLint or Stylelint required.                |
| [`@cssdoc/language-server`](servers/language-server) | `servers/language-server` | An editor-agnostic LSP: completion, hover, definition, and deprecation quick-fixes.     |
| [`cssdoc-vscode`](servers/vscode)                    | `servers/vscode`          | A thin VS Code extension that runs the language server.                                 |
| [`cssdoc for Zed`](servers/zed)                      | `servers/zed`             | A Zed language-server extension in development.                                         |

### Syntax highlighting

| Package                                                               | Path                               | What it is                                |
| --------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------- |
| [`@cssdoc/codemirror`](syntaxes/cssdoc/codemirror)                    | `syntaxes/cssdoc/codemirror`       | CodeMirror highlighting for cssdoc.       |
| [`@cssdoc/tmlanguage`](syntaxes/cssdoc/tmlanguage)                    | `syntaxes/cssdoc/tmlanguage`       | TextMate grammar for cssdoc.              |
| [`@cssdoc/grammarkdown-codemirror`](syntaxes/grammarkdown/codemirror) | `syntaxes/grammarkdown/codemirror` | CodeMirror highlighting for Grammarkdown. |
| [`@cssdoc/grammarkdown-tmlanguage`](syntaxes/grammarkdown/tmlanguage) | `syntaxes/grammarkdown/tmlanguage` | TextMate grammar for Grammarkdown.        |

## Develop

See [contributor instructions](CONTRIBUTING.md) for setup, checks, and project conventions.

## License

MIT
