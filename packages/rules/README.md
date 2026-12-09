# @cssdoc/rules

The shared catalog of cssdoc diagnostic rules. The package has no runtime dependencies.
`@cssdoc/core` and `@cssdoc/core/lite` re-export the catalog for existing consumers.

Import `@cssdoc/rules` for the lightweight catalog and rule types. Import `@cssdoc/rules/docs`
for category descriptions, rule descriptions, and version-aware reference links. Keep inline
Markdown descriptions safe for VitePress: don't put raw `<tag>` or `{{` outside code spans.
See [Adding a lint rule](https://github.com/thedannywahl/cssdoc/blob/main/CONTRIBUTING.md#adding-a-lint-rule)
for the contributor workflow.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/reference/project/lint)
