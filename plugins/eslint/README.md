# @cssdoc/eslint-plugin

The cssdoc ESLint plugin checks CSS documentation and class usage in JSX and HTML. It adapts the
shared [`@cssdoc/lint-core`](https://www.npmjs.com/package/@cssdoc/lint-core) and
[`@cssdoc/providers`](https://www.npmjs.com/package/@cssdoc/providers) behavior to ESLint.

It supports ESLint 10.16 and later in the 10.x line. The optional CSS and HTML parsers support
`@eslint/css` 2.0.1 and later in the 2.x line and `@html-eslint/parser` 0.69.x, respectively.

Use `cssdoc.configs.embedded()` to check doc comments in CSS-in-JS templates. It reuses ESLint's
JavaScript AST to discover templates and resolve supported local string interpolations. Configure
a TypeScript-capable ESLint parser for TypeScript files. `cssdoc.configs.full()` includes this
preset alongside CSS doc checks and class-usage checks.

For a Stylelint host, use
[`@cssdoc/stylelint-plugin`](https://www.npmjs.com/package/@cssdoc/stylelint-plugin).

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/guide/setup/linting) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/eslint-plugin/)
