# Migration and recovery reference

The 1.0 grammar removes legacy tags and changes some header and directive syntax. The migration
commands handle unambiguous changes and report anything that needs your judgment. They support
`0.18.x`, `0.19.x`, and `0.20.x` inputs; choose the version your files use.

Work in a version-controlled project, review the diff, and keep the generated reports until you've
resolved their issues. Run the commands from the project root: file, report, and journal paths are
relative to the current working directory.

## Update regex imports

`@cssdoc/regex` no longer exports the runtime resolver, compilation helpers, custom escaping
helpers, or `_SOURCE` constants. Import native patterns and use their `.source` and `.flags` to
compose new expressions. Use `RegExp.escape` for literal runtime input; it requires Node 24 or a
current browser.

## Migrate configs and CSS

Install the 1.0 prerelease of `@cssdoc/cli`, then pass the paths you want to migrate:

```sh
cssdoc migrate-config cssdoc.json --source-version 0.20.x
cssdoc migrate-source src/components.css --source-version 0.20.x
```

Include each config in an `extends` chain when migrating inherited settings. A child needs review
while an inherited config remains unmigrated; migrating the parent and resuming clears that issue.
The config migrator
preserves JSONC comments, adds `configVersion`, updates supported settings, and reports conflicts
instead of choosing between them. The source migrator converts supported legacy tags, header
metadata, and rule directives. For example, it converts `undocumented-modifier` directives to
`undocumented-surface(modifier)`. Ambiguous or unsupported syntax remains for review.
It also converts a positional property type such as `@property --size <length>` to
`@property --size {@syntax "<length>"}`. Conflicting or malformed descriptors need review.

For static ESLint or Stylelint JSON/JSONC configs, select the host:

```sh
cssdoc migrate-host-config eslint.config.json --host eslint --source-version 0.20.x
cssdoc migrate-host-config .stylelintrc.json --host stylelint --source-version 0.20.x
```

Dynamic host configs aren't rewritten; the report identifies them for manual migration.
Replace boolean cssdoc rule severities in host options with `"off"`, `"warn"`, or `"error"`.

Two rules are gone in 1.0. `record-summary-conflict` went with `@summary`, and
`alias-requires-canonical` went because an `{@alias}` without a target now reports
`invalid-inline-tag`. The migrators keep any setting for either rule and flag it for review, so
remove it once you've checked the new rule's severity.

`unknown-custom-property` now checks `var()` names in your
[`ruleOptions.propertyNamespaces`](/reference/project/config#ruleoptions). Set the namespaces you own,
for example `["acme"]`, to turn it on for `--acme-*` properties.

## Review reports and resume

Each command prints a JSON report. Each file has a `migrated`, `unchanged`, or `needs-review`
status, before and after hashes, and any issues with IDs, reasons, and source ranges when available.
A `conflicting-declarations` issue for overlapping edits leaves that file unchanged for manual review while other files continue. A command
exits non-zero if files still need review or saved state can't be recovered.
Migration reports contain unresolved migration issues, not ordinary lint warnings. Run your configured
linter afterward to review warnings against the final project configuration.

After command-line options are parsed, migration failures are JSON objects on standard error with
`code` and `message` fields, and a `path` for state errors. Unclassified failures use
`migration-failed`; missing input paths use `invalid-migration-input`. Option parsing errors use
the CLI's regular text diagnostics.

The default reports are `.cssdoc-migration-report.json`, `.cssdoc-source-migration-report.json`,
and host-specific files such as `.cssdoc-eslint-migration-report.json`. Each command writes a
pending journal before changing files and removes it after completing the run. Use `--report` and
`--journal` to select other project-relative paths.

If a run is interrupted, resume it with the same source version and, for host configs, the same
host. Resume a pending journal before editing reported files or recording resolutions:

```sh
cssdoc migrate-source --source-version 0.20.x --resume
cssdoc migrate-host-config --host eslint --source-version 0.20.x --resume
```

## Record reviewed changes

After editing a reported file, create a JSON resolution with its project-relative path, the IDs
you resolved, and an updated UTF-16 range or `null` for every issue that remains. Copy the actual
IDs from your report:

<<< ../../../../examples/documentation/reference-project-migration/record-reviewed-changes.json{json}

Record the resolution against the matching report and journal, then resume:

```sh
cssdoc resolve-migration review.json \
  --report .cssdoc-source-migration-report.json \
  --journal .cssdoc-source-migration-journal.json
cssdoc migrate-source --source-version 0.20.x --resume
```

The resolution command doesn't edit your source. The resumed run updates its fingerprints and keeps
unresolved issues in the report. Repeat the review until the report has no `needs-review` files.
Then run your project's lint and documentation builds against the migrated sources.

If a migrated file is missing, its report retains its fingerprints and structure-policy provenance.
Restore the file before resolving the `file-missing` issue. Changing its contents during review
invalidates the saved structure-policy provenance.

To explicitly associate a missing entry with a moved file, first resume to record `file-missing`.
Then use a separate resolution file:

<<< ../../../../examples/documentation/reference-project-migration/record-reviewed-changes-2.json{json}

Run `resolve-migration` with the matching report and journal. The old path must be absent, the new
path must not already have a report entry, and its nonempty contents must match the saved migrated
fingerprint. The command doesn't change either source file. It retains other issues and adds a
`file-moved` issue for review. Resolve that issue with the usual resolution format before resuming.
Reports containing structure-policy provenance can't be remapped this way; restore the original
path instead.

## Programmatic migration

Import text and file migration APIs from `@cssdoc/config/migrate`. The text APIs return proposed
content and issues without writing; the file runners use the same reports, atomic writes, and
recovery journals as the CLI. `parseCssDocConfigMigrationReport` validates a saved report, and
`recordCssDocConfigMigrationResolution` records reviewed edits.

When migrating `structureIgnore` through an `extends` chain, use the file runner with the inherited
configs selected as inputs. With the text API, supply the effective legacy inherited list as
`inheritedStructureIgnore`; otherwise the migration reports the setting for review.
Move linter host options `modifierConvention` and `structureIgnore` into `cssdoc.json` as
`modifierConvention` and `ruleOptions.structureIgnore`, respectively. The host migrator reports
these settings for manual review.

The 1.0 model no longer contains the legacy property `defaultValue` field. Use `initialValue` for
registered or authored initial values, and regenerate saved JSON models with the current producer.
The legacy record fields `usage`, `accessibility`, `privateRemarks`, `see`, and `compat` are also
removed. Read the corresponding `@remarks` bodies from `prose`, including their `remarkKind` and
privacy metadata.

`migrateConfigText` preserves JSONC comments, adds `configVersion`, updates cssdoc-hosted schema
URLs, and leaves custom schema URLs intact. Pass a validated previous report entry as `previousFile`
to retain unresolved issues on a rerun or detect a file changed since migration. File runners persist
reports and pending journals, reconcile hashes on resume, and leave invalid UTF-8 inputs unchanged.
After a manual edit, `recordCssDocConfigMigrationResolution` updates the report with the edited
contents, resolved issue IDs, and a range or `null` for each remaining issue; persist that report
before resuming the runner.

## Format and mappings

Reports accept exactly reportVersion 1. Pending journals record planned hashes before writes;
recovery compares original and proposed hashes and requires review when neither matches. A no-op
rerun preserves finalized reports. Overlapping edits use conflicting-declarations and leave the
affected source unchanged. UTF-8 BOMs are preserved during writes; invalid UTF-8 inputs need review.

| Legacy form                                        | 1.0 form / action                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| @summary                                           | Record header after a divider; ambiguous summaries need review     |
| @usage, @a11y/@accessibility, @compat, @see, @todo | @remarks with usage, a11y, compat, see, todo kind                  |
| @category, @animation, @tokens                     | @group, @keyframes, @token                                         |
| @demo                                              | @example; update preview integrations manually                     |
| @members                                           | Comma-separated @member                                            |
| Positional private membership                      | restricted relationship metadata / structure keyword               |
| @defaultValue                                      | Registration initial value only when established; otherwise review |
| Per-surface null example filter                    | all, to retain the old no-filter meaning                           |
| usage/compat/accessibility/see section keys        | remarks:usage/compat/a11y/see                                      |
| Bare/unversioned model                             | Regenerate with the current producer                               |

See [the migration guide](/guide/migrating-to-1) for the normal workflow and
[command options](/reference/project/cli) for paths, output channels, and exits.
