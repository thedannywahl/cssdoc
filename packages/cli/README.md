# @cssdoc/cli

The cssdoc CLI lints CSS documentation and migrates older projects to the 1.0 grammar. It uses
`@cssdoc/lint-core` and `@cssdoc/config`, without requiring a host linter.
Linting supports CSS dialects and embedded CSS in recognized host files, preserving host locations
for diagnostics and fixes.

Invalid configuration exits with code 1 and reports the error on stderr. With `--format json`,
the error is a JSON object with `code` and `message` fields.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/)
