# Evaluate dynamic import extension rewriting

Tracking issue: [#186](https://github.com/thedannywahl/cssdoc/issues/186)

## Context

The root TypeScript configuration uses `noEmit`, and the sweep found no configured relative
extension rewriting or dynamic-import path that requires different handling. The
`--disableDynamicImportExtensionRewriting` option isn't a general-purpose speed setting.

## Plan

1. Identify a real emitting build that enables relative extension rewriting and an actual dynamic
   import whose resolver requires different treatment. Record the responsible compiler or bundler.
2. Compare emitted static and dynamic import paths and resolver behavior on every affected runtime,
   including invalid or missing paths and cross-package imports.
3. Leave the flag disabled when its prerequisites or a demonstrated need are absent. If a change
   is justified, add focused emitted-output and runtime resolution tests and run affected builds.

## Exit

Document the tested resolver contract or retain the current configuration unchanged.
