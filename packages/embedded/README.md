# @cssdoc/embedded

Extracts CSS from tagged templates, HTML-like style blocks, and Markdown fences while preserving
source positions. It builds on [`@cssdoc/core`](https://www.npmjs.com/package/@cssdoc/core)
and [`@cssdoc/dialects`](https://www.npmjs.com/package/@cssdoc/dialects) for emitters and editors.

Browser consumers need a runtime with `RegExp.escape`; cssdoc doesn't include a polyfill.

`projectCssWithInterpolations` returns the projected CSS alongside UTF-16 source ranges for masked
JavaScript interpolations. Statement-position ranges are distinguished from other dynamic ranges;
this metadata doesn't resolve interpolation values.
Embedded parsing and linting don't infer custom-property references or validate values from
declarations containing dynamic interpolations. A modifier or part class with a stable static prefix
and dynamic suffix is represented as a wildcard family; other selector interpolations remain unresolved.
Document a part family using a trailing wildcard, such as `@part .card__item-* - Items.`.
For BEM modifier families, use the full class name, such as `@modifier card--size-* - Sizes.`.
Caller-supplied interpolation ranges extend the scanner's ranges. Exact matches are combined, but
partial overlaps are rejected.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/guide/write/embedded-css) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/embedded/)
