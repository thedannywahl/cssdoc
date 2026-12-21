# Evaluate source-phase imports

Tracking issue: [#172](https://github.com/thedannywahl/cssdoc/issues/172)

## Context

`import source` is separate from stable ES2026. No approved browser or VS Code web compiler use
case was identified in the TypeScript sweep, so don't add it solely as a language-feature update.

## Plan

1. Establish an approved concrete use case and identify its supported runtimes, TypeScript
   declarations, module resolution, and bundler behavior.
2. Prototype valid, invalid, and unsupported-host paths in isolation. Measure binary and bundle
   impact, initialization, resource lifecycle, licensing, and error propagation.
3. Preserve existing behavior where support or a benefit isn't demonstrated. If adoption is
   approved, add focused integration tests on minimum hosts, update docs, and add any required
   Changeset.

## Exit

Record a compatibility-backed adoption decision or continue without source-phase imports.
