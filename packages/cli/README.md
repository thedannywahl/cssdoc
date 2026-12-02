# @cssdoc/cli

Host-agnostic CSS documentation linting and config migration. `cssdoc lint` runs the same
[`@cssdoc/lint-core`](../lint-core) rules as the Stylelint and ESLint adapters, with no host linter
required.

## Install

```sh
npm i -D @cssdoc/cli
```

## Use

Run `cssdoc` with no arguments in an interactive terminal for a guided lint flow. It asks which CSS
path or glob to lint, whether to apply safe fixes, and whether warnings should fail the run.

For scripts and CI, use the explicit command:

```sh
cssdoc lint "src/**/*.css"
```

`cssdoc lint` always requires at least one file or glob and never prompts. Run `cssdoc --help` or
`cssdoc lint --help` for generated command help, and `cssdoc --version` for the installed version.

`cssdoc lint` auto-loads the nearest `cssdoc.jsonc`/`cssdoc.json` per file — honoring `extends`,
`providers`, rule severities, and `ruleOptions.structureIgnore` — exactly as the Stylelint and ESLint plugins do.

Options:

- `--format pretty|json|github` (default `pretty`). `github` emits `::error`/`::warning` annotations
  for GitHub Actions.
- `--quiet` — drop warning-severity violations from the report (and from the exit-code calculation).
- `--max-warnings <n>` — fail if more than `n` warnings are reported (default: unlimited).
- `--fix` — apply deterministic autofixes for the safe doc-scaffold subset before reporting.

Exit code is non-zero when any error-severity violation remains after fixes are applied (or the
`--max-warnings` count is exceeded).

In an interactive terminal, the default `pretty` format uses a structured terminal presentation.
Redirected `pretty` output stays plain text, and `json` and `github` are always undecorated for
machine consumption.

```sh
cssdoc lint "src/**/*.css" --fix --format github --max-warnings 0
```

Globs are `.gitignore`-aware from the nearest Git root and always exclude `node_modules`. Root
`.gitignore` negations are honored; nested `.gitignore` files are not read yet.

Per-glob rule overrides live in `cssdoc.jsonc` next to normal rule severities:

```jsonc
{
  "rules": {
    "missing-summary": "error",
  },
  "overrides": [
    { "files": "docs/**/*.css", "rules": { "missing-summary": "off" } },
    { "files": ["examples/**/*.css"], "rules": { "missing-summary": "warn" } },
  ],
}
```

Override globs are relative to the config file where they're authored. Matching overrides apply in
declaration order, so later matches win.

## Shell completion

Generate completion scripts with `cssdoc complete <shell>`. Supported shells are `zsh`, `bash`,
`fish`, and `powershell`.

For a one-time zsh session:

```sh
source <(cssdoc complete zsh)
```

To install zsh completion permanently:

```sh
cssdoc complete zsh > ~/.cssdoc-completion.zsh
echo 'source ~/.cssdoc-completion.zsh' >> ~/.zshrc
```

Use the corresponding shell name and startup file for bash, fish, or PowerShell.

## Migrate a config

Run the migration explicitly against legacy config files; the source version is required:

```sh
cssdoc migrate-config cssdoc.json --source-version 0.20.x
```

The command writes a pending `.cssdoc-migration-journal.json` before editing, applies deterministic
conversions, and then writes `.cssdoc-migration-report.json`. Review the report for unresolved cases.
A completed run removes its journal; if interrupted, resume with the same source version:

```sh
cssdoc migrate-config --source-version 0.20.x --resume
```

The report is printed as JSON. The command exits non-zero while any file needs review or when saved
state cannot be read or recovered. Paths are relative to the current working directory; pass each
config path explicitly.

## Migrate source directives

Run the CSS source migration explicitly with the legacy source version:

```sh
cssdoc migrate-source src/components.css --source-version 0.20.x
```

The command rewrites one-to-one rule-ID renames that preserve suppression scope. It safely converts
legacy prose tags by adding required dividers and mapping `@usage`, `@compat`, `@a11y`,
`@accessibility`, `@see`, and `@todo` to their 1.0 remark kinds; it maps `@privateRemarks` to a
private `@remarks` block. Single-line `@summary` tags move to record-header prose. Isolated
`@visibility internal` and `@visibility public` tags migrate to `{@private}` and an unmarked record,
respectively. Valid single-line `@members` lists migrate to comma-separated `@member` lists;
malformed or multiline lists remain for review. Multiline summaries, explanations, and conflicts
also remain for review. Positional membership `private` markers move to `{@restricted}` when their
header placement is unambiguous; a trailing `private` in prose is left for review.
Tag-scoped legacy directive IDs remain unchanged and, along with unknown IDs, are reported for
review. The command also reports ambiguous legacy `@remarks` blocks, unrecognized remark kinds, and
any remaining missing prose dividers identified by the 1.0 parser, leaving those comments unchanged
for review. It also reports legacy `@annotations` legends for manual conversion to `@annotation`
blocks. It adds the required divider to safe legacy `@example` tags and converts
`@example labels=[...]` headers to positional labels without changing example bodies. It flags
invalid example headers, removed `{@label}` tags, standalone `@interaction`/`@alias` metadata, and
removed `@demo` integrations for manual updates.
Legacy `@element` profile prefixes are also reported for conversion to `{@profile ...}`.
It writes a pending
`.cssdoc-source-migration-journal.json` before editing, then records outcomes in
`.cssdoc-source-migration-report.json`. Resume interrupted or reviewed runs with:

```sh
cssdoc migrate-source --source-version 0.20.x --resume
```

The report is printed as JSON, and the command exits non-zero while any file needs review.
If a migration report or journal can't be read or written, the command prints a JSON object with
`code`, `path`, and `message` to standard error. A failed report write leaves the journal in place
for recovery.

## Record reviewed migration issues

After editing a reported file, create a JSON resolution with its project-relative path, the issue
IDs resolved by your edit, and an updated UTF-16 offset range (or `null`) for every remaining issue:

```json
{
  "path": "src/components.css",
  "resolvedIssueIds": ["config-example"],
  "issueRanges": { "config-other": { "start": 10, "end": 20 } }
}
```

Use the IDs from the report. Record the review against the matching report and journal:

```sh
cssdoc resolve-migration review.json \
  --report .cssdoc-source-migration-report.json \
  --journal .cssdoc-source-migration-journal.json
cssdoc migrate-source --source-version 0.20.x --resume
```

Resume an interrupted journal before recording a resolution. The command doesn't change the
reviewed file and exits non-zero if any report issues remain.

## Migrate host configs

Migrate static ESLint or Stylelint JSON/JSONC configs with the appropriate host selection:

```sh
cssdoc migrate-host-config eslint.config.json --host eslint --source-version 0.20.x
cssdoc migrate-host-config .stylelintrc.json --host stylelint --source-version 0.20.x
```

The command rewrites supported `cssdoc/valid-doc-comments` rule options and reports unknown or
ambiguous settings for review. Dynamic host configs are left unchanged and reported for manual
migration. Each host has a separate journal and report, such as `.cssdoc-eslint-migration-report.json`;
use `--resume` with the same `--host` and source version to recover an interrupted run.

## License

MIT
