# @cssdoc/embedded

Extracts CSS from tagged templates, HTML-like style blocks, and Markdown fences while preserving
source positions. It builds on [`@cssdoc/core`](https://www.npmjs.com/package/@cssdoc/core)
and [`@cssdoc/dialects`](https://www.npmjs.com/package/@cssdoc/dialects) for emitters and editors.

Browser consumers need a runtime with `RegExp.escape`; cssdoc doesn't include a polyfill.

`projectCssWithInterpolations` returns the projected CSS alongside UTF-16 source ranges for masked
JavaScript interpolations. Statement-position ranges are distinguished from other dynamic ranges;
this metadata doesn't resolve interpolation values.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/1.0/guide/write/embedded-css) | [API Reference](https://cssdoc.dev/1.0/api/packages/@cssdoc/embedded/)
