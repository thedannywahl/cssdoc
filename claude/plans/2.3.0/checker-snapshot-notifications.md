# Evaluate TypeScript snapshot file notifications

Tracking issue: [#187](https://github.com/thedannywahl/cssdoc/issues/187)

## Context

The language server already scopes compiler snapshots and uses an invalidate/rebuild strategy.
Snapshot file notifications are a possible optimization, not a reason to replace a working
invalidation path without measured evidence.

## Plan

1. Measure repeated open/edit/close workloads, response latency, and retained resources with the
   current strategy. Prototype notifications only if a relevant bottleneck and potential benefit
   are demonstrated.
2. Compare unsaved overlays, removed documents, changed and newly created/deleted external
   dependencies, tsconfig inheritance, workspace boundaries, diagnostics, and stale snapshots.
3. Preserve the existing fallback, error reporting, and snapshot disposal on success and failures.
   Compare incremental results with a fresh project.
4. Run `servers/language-server/tests/checker-projects.test.ts`, `checker-external.test.ts`, and
   relevant server/watch and interpolation suites; repeat latency and resource measurements.
   Add a Changeset for any shipped language-server behavior change.

## Exit

Adopt only a measured, behavior-preserving improvement; otherwise retain invalidate/rebuild.
