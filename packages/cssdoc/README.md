# @cssdoc/cssdoc

![cssdoc: TSDoc, for CSS](https://cssdoc.dev/og.png)

TSDoc, for CSS. Turn documented stylesheets into a model your tools can query, validate, and
present. The umbrella package brings cssdoc's parser, semantic index, and host-agnostic providers
together in one import.

## Why cssdoc?

- **Keep documentation with the CSS.** Write structured comments beside the styles they describe.
- **Trust the selectors.** Derive modifiers, parts, states, and custom properties from the CSS AST
  instead of maintaining a second list.
- **Build on one model.** Share documentation facts across diagnostics, completion, hover, and
  definitions, without tying your integration to a framework or editor.

## See it in action

Parse a stylesheet with `parseCssDocs`, build a queryable index with `createIndex`, or diagnose its
documentation with `lintModel`. All three are available from `@cssdoc/cssdoc`; the linked guide
and package API cover their usage.

## Get started

[Install @cssdoc/cssdoc from npm](https://www.npmjs.com/package/@cssdoc/cssdoc). Choose the release
that matches the documentation below; Node.js integrations require Node.js 26.15.1 or newer.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/guide/getting-started) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/cssdoc/)

## Go further

- Load project configuration with [`@cssdoc/config`](https://www.npmjs.com/package/@cssdoc/config).
- Publish with [`@cssdoc/markdown`](https://www.npmjs.com/package/@cssdoc/markdown),
  [`@cssdoc/html`](https://www.npmjs.com/package/@cssdoc/html),
  [`@cssdoc/json`](https://www.npmjs.com/package/@cssdoc/json), or
  [`@cssdoc/llms`](https://www.npmjs.com/package/@cssdoc/llms).
- Get the editor experience from
  [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=cssdoc.cssdoc-vscode)
  or [Open VSX](https://open-vsx.org/extension/cssdoc/cssdoc-vscode).
- Need only the parser? Use [`@cssdoc/core`](https://www.npmjs.com/package/@cssdoc/core).

Configuration, emitters, and editor extensions are separate installations, not umbrella exports.

## License

MIT
