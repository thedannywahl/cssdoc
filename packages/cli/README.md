# @cssdoc/cli

The cssdoc CLI lints CSS documentation and migrates older projects to the 1.0 grammar. It uses
`@cssdoc/lint-core` and `@cssdoc/config`, without requiring a host linter.
Linting supports CSS dialects and embedded CSS in recognized host files, preserving host locations
for diagnostics and fixes.

Invalid configuration exits with code 1 and reports the error on stderr. With `--format json`,
the error is a JSON object with `code` and `message` fields.
Migration commands accept slash or backslash path separators. `resolve-migration` uses the config
migration report and journal paths by default; pass `--report` and `--journal` for other runs.

Run config and source migration together with explicit selections, for example
`cssdoc migrate --source-version 0.20.x --config cssdoc.json --source 'src/**/*.css'`.

Repeat `--config` for each legacy config in the `extends` chain and `--source` for more globs.
Omit either option to run just the other phase. The command stops before source migration when
configs need review. After reviewing issues, resume with
`cssdoc migrate --source-version 0.20.x --resume`; retain the coordinator manifest, reports, and
any pending journals.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/reference/project/cli)
