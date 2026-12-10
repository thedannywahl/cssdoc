# @cssdoc/cli

`@cssdoc/cli` — host-agnostic CSS documentation linting and versioned config migration. The lint
command runs the same `@cssdoc/lint-core` rules as the Stylelint and ESLint adapters, loading the
nearest `cssdoc.jsonc`/`cssdoc.json` per file via `@cssdoc/config`.

## Classes

- [CssDocProjectLoadError](classes/CssDocProjectLoadError.md)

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
