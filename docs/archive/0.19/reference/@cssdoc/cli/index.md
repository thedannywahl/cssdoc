# @cssdoc/cli

`@cssdoc/cli` — a host-agnostic `cssdoc lint` command: the same `@cssdoc/lint-core` rules the
Stylelint and ESLint adapters run, with no host linter required. Auto-loads the nearest
`cssdoc.jsonc`/`cssdoc.json` per file (honoring `extends`, `providers`, and `structureIgnore`) exactly
as the plugins do, via `@cssdoc/config`.

## Interfaces

- [FileResult](interfaces/FileResult.md)
- [LintCliOptions](interfaces/LintCliOptions.md)
- [LintCliResult](interfaces/LintCliResult.md)

## Type Aliases

- [OutputFormat](type-aliases/OutputFormat.md)

## Functions

- [formatResults](functions/formatResults.md)
- [lintFiles](functions/lintFiles.md)
- [resolveFiles](functions/resolveFiles.md)
- [runLint](functions/runLint.md)
