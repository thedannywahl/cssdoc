# Evaluate ES2026 map insertion methods

Tracking issue: [#182](https://github.com/thedannywahl/cssdoc/issues/182)

## Context

`packages/index/src/build.ts` groups properties into sets and `emitters/markdown/src/group.ts`
groups labels. `Map.prototype.getOrInsertComputed()` is a possible simplification, but supported
standalone Node, browser consumers, and the VS Code host must all be checked independently. A
synthetic release-grouping microbenchmark isn't evidence of an end-to-end benefit.

## Plan

1. Map each candidate's runtime consumers and verify minimum-host support and behavior. Include
   Node, relevant browsers, and editor hosts rather than assuming a shared engine version.
2. Compare current and candidate implementations on repeated and absent keys, callback laziness,
   insertion order, returned identity, and present keys whose values are `undefined`.
3. Treat `packages/core/src/normalization-cache.ts` separately: it intentionally stores
   `undefined` and evicts before insertion. Don't mechanically replace its cache logic.
4. Benchmark representative end-to-end workloads and compare generated output. Retain the current
   code when support or a practical benefit isn't established. If adopted, add focused tests,
   run affected packages and consumer checks, and add any required Changeset.

## Exit

Record host support, equivalent behavior, and measured impact, or document why no change is useful.
