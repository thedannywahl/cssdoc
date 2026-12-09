# @cssdoc/core

Parses cssdoc comments into a serializable model, with two main parsing entry points:

- `@cssdoc/core`: full stylesheet parsing with `parseCssDocs`, CSS AST extraction, and Markdown-aware
  doc comments.
- `@cssdoc/core/lite`: comment parsing and model helpers with plain-text prose, without a stylesheet
  parser or Markdown engine. Suitable for smaller browser bundles; it doesn't include `parseCssDocs`.

For parsing, indexing, and providers in one import, start with
[`@cssdoc/cssdoc`](https://www.npmjs.com/package/@cssdoc/cssdoc).

Browser consumers of `@cssdoc/core/lite` need a runtime with `RegExp.escape`; cssdoc doesn't
include a polyfill.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/guide/getting-started) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/core/)
