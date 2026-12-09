# @cssdoc/core

Parses cssdoc comments and the CSS AST into a serializable model. Choose this package for parser-only
integrations and focused entry points such as `@cssdoc/core/lite`.

For parsing, indexing, and providers in one import, start with
[`@cssdoc/cssdoc`](https://www.npmjs.com/package/@cssdoc/cssdoc).

Browser consumers of `@cssdoc/core/lite` need a runtime with `RegExp.escape`; cssdoc doesn't
include a polyfill.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/guide/getting-started) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/core/)
