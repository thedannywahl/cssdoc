# Evaluate attribute-sensitive import declarations

Tracking issue: [#185](https://github.com/thedannywahl/cssdoc/issues/185)

## Context

Existing JSON imports already use `with { type: "json" }`, and `docs/env.d.ts` contains
bundler-specific ambient declarations. No attribute-sensitive ambient-module use case was
identified during the TypeScript sweep.

## Plan

1. Identify a concrete import whose runtime or bundler actually implements the desired attribute.
   Document its supported environments and resolution behavior before changing declarations.
2. Prototype declarations in the owning project, not as project-global declarations in published
   libraries. Test accepted imports, missing or invalid attributes, type errors, and actual runtime
   or bundler behavior.
3. Keep current declarations when no supported use case or measurable correctness benefit exists.
   If adopted, run the affected type-check, build, and minimum-runtime integration tests.

## Exit

Document a tested use case and bounded implementation, or keep the existing declarations.
