# Evaluate upstream TypeDoc for TypeScript 7

Tracking issue: [#174](https://github.com/thedannywahl/cssdoc/issues/174)

## Context

The workspace uses `typedoc-ts7`; the upstream release checked during the sweep declared TypeScript
5/6 peers only. Upstream TypeScript 7 support was tracked in
[TypeStrong/typedoc#3098](https://github.com/TypeStrong/typedoc/issues/3098). Don't substitute the
old TypeScript compiler API or remove the fork based on an assumption of compatibility.

## Plan

1. Recheck upstream TypeDoc's released TypeScript support and plugin compatibility. Continue using
   the fork until an upstream release explicitly supports the compiler version in use.
2. Test the supported upstream release in an isolated checkout. Compare generated API pages,
   symbols, cross-package links, sidebar, declarations, and the paths in
   `docs/tsconfig.typedoc.json`. Check `@cssdoc/typedoc` option forwarding and output.
3. Review the TypeScript 7-specific type bridge in `docs/.vitepress/config.ts` only when the
   dependency can express the same checked shape. Preserve symbol identity and existing links.
4. Adopt upstream only after compatibility, build and consumer checks pass. Update dependencies,
   relevant docs, and Changesets where published package behavior or dependencies change.

## Exit

Publish a verified migration decision or retain the fork with the remaining compatibility gaps.
