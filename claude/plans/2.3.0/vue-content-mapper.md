# Evaluate Vue content-mapper adoption

Tracking issue: [#176](https://github.com/thedannywahl/cssdoc/issues/176)

## Context

Plain TypeScript checking doesn't currently inspect the docs' Vue scripts and templates. An
isolated test of `@vue/content-mapper` 4.0.0-alpha.15 included all 27 docs Vue components and
detected script, template, and prop errors; a UTF-16 diagnostic-position fixture also passed.
The resulting docs type/config issues were fixed. With `isolatedDeclarations` enabled, the alpha
then reported 55 TS9010/TS9039 diagnostics involving generated virtual Vue code; a diagnostic-only
run with that option disabled had no semantic diagnostics. The repository setting wasn't changed.

The mapper is external executable code: `tsc --runExternalCode` permits it to execute, and it can
load configured Vue plugins. A VitePress build alone isn't Vue type-checking.

## Plan

1. Recheck supported mapper and TypeScript releases, package integrity, peer versions, dependency
   and plugin-loading behavior, and the origin of the declaration diagnostics. Prefer a stable
   supported release. Keep execution isolated and offline during evaluation.
2. Reproduce the declaration issue with a minimal fixture and investigate an upstream fix or a
   separately justified docs-only declaration policy. Don't suppress diagnostics or weaken the
   repository's compiler settings merely to make the experiment pass.
3. Test positive and negative script/template/prop diagnostics, source mappings including UTF-16,
   Vue file inclusion, editor navigation and incremental updates, and VitePress builds. Compare
   representative baseline and mapped performance with explicit measurement limitations.
4. Review the external-code trust boundary and obtain approval before adding the dependency or
   enabling `--runExternalCode` in normal workspace or CI commands. Pin and review any approved
   version and avoid enabling unreviewed mapper plugins.
5. If adoption is approved, add repeatable coverage for the failure cases, verify the full
   docs/type-check/build workflow, and document the trust boundary and limitations.

## Exit

Either adopt a supported mapper with explicit approval and passing checks, or record the blocker
and retain the current behavior without silently claiming Vue files are type-checked.
