# @cssdoc/index

A queryable semantic index over the [`@cssdoc/core`](https://www.npmjs.com/package/@cssdoc/core)
model, with source spans and a host-agnostic
usage abstraction. Providers, lint adapters, emitters, and editor tooling use it.

Use [`@cssdoc/cssdoc`](https://www.npmjs.com/package/@cssdoc/cssdoc) for the combined parser,
index, and provider API.

`resolveTemplateImports` links host-supplied template imports and documented exports across a
complete set of portable source keys. It resolves relative paths and supported host extensions
without choosing between ambiguous matches; hosts can supply module resolution for aliases.
Its results retain private authoring data and aren't a public model projection.
`withImportedSelectorContexts` can attach resolved, selector-classified component references
after validating their source-local record identities. Project the result before publishing.
Use `withImportedSelectorContextsBySource` to process all sources in one pass.

`withTemplateCompositions` propagates declared custom properties through uniquely resolved
same-file and imported composition references. Local declarations take precedence; conflicting
targets and cyclic chains remain unresolved. The `composedFrom` chain records each source-qualified
origin. These results contain authoring data: public projection keeps a composed property only
when every origin is uniquely visible.

<!-- cssdoc-docs-link -->

[API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/index/)
