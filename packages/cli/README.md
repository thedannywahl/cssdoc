# @cssdoc/cli

The cssdoc CLI lints CSS documentation and migrates older projects to the 1.0 grammar. It uses
`@cssdoc/lint-core` and `@cssdoc/config`, without requiring a host linter.
Linting supports CSS dialects and embedded CSS in recognized host files, preserving host locations
for diagnostics and fixes.

Invalid configuration exits with code 1 and reports the error on stderr. With `--format json`,
the error is a JSON object with `code` and `message` fields.
Migration commands accept slash or backslash path separators. `resolve-migration` uses the config
migration report and journal paths by default; pass `--report` and `--journal` for other runs.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/)
