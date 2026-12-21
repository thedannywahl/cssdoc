# Command line

Install `@cssdoc/cli` with Node.js 26.15.1 or later. The executable is `cssdoc`.
Run `cssdoc --help` or a subcommand's `--help` for its accepted syntax.

## Commands

| Command                          | Purpose                                                  |
| -------------------------------- | -------------------------------------------------------- |
| `lint <paths...>`                | Check stylesheets or supported embedded sources          |
| `migrate`                        | Migrate selected configs, then CSS sources               |
| `migrate-config [paths...]`      | Upgrade selected legacy cssdoc configs                   |
| `migrate-source [paths...]`      | Upgrade safe legacy comment/directive syntax             |
| `migrate-host-config [paths...]` | Upgrade static ESLint/Stylelint options                  |
| `resolve-migration <resolution>` | Record reviewed issue resolutions without editing source |
| `complete <shell>`               | Generate zsh, bash, fish, or PowerShell completions      |

Without arguments, a terminal session offers a guided lint flow. Noninteractive commands must supply
required inputs; migration resume can use saved report/journal inputs. Quote globs to let cssdoc
expand them rather than your shell.

## Lint options

| Option                          | Default  | Effect                                                            |
| ------------------------------- | -------- | ----------------------------------------------------------------- |
| `--format pretty\|json\|github` | `pretty` | Terminal text, per-file JSON results, or GitHub workflow messages |
| `--quiet`                       | false    | Filter warnings before counts/reporting                           |
| `--max-warnings <n>`            | `-1`     | Fail above the warning limit; -1 means unlimited                  |
| `--fix`                         | false    | Apply deterministic scaffold edits, then lint again               |
| `--no-ignore`                   | false    | Include Git-ignored inputs, except `node_modules`                 |
| `--no-resolve-interpolations`   | enabled  | Use scanner-only behavior for JavaScript and TypeScript hosts     |

Paths/globs resolve from the current directory; duplicate matches are removed and sorted. The
nearest Git root's `.gitignore` applies, nested ignore files don't, and `node_modules` is excluded.
Every requested path or glob must select at least one input; unmatched or entirely ignored patterns
fail the run, including when another pattern matches. Use `--no-ignore` for intentionally ignored
inputs. This option doesn't change project source discovery.
Each file loads its nearest config. Cross-file checks use that config's sources/providers, with
incomplete scope when no governing project exists. Invalid configs/provider failures stop the run.

For JavaScript and TypeScript hosts, linting parses the source and resolves supported local literal
interpolations. Oxc is used by default; Babel is used if Oxc's native binding can't load. Invalid
host syntax stops the run instead of triggering a parser fallback. The interpolation opt-out also
applies to project sources and uses the existing scanner without resolving literal values.

Exit 0 means no errors and no warning-limit overage; exit 1 means a lint failure or command error.
`--format json` lint results are per-file objects with `file` and `violations`, not a published model.
Invalid configurations and project/provider load failures emit one JSON object on stderr with
`code` (`invalid-config`, `invalid-input`, or `project-load-failed`) and `message`, leave stdout empty, and exit 1.
These expected failures don't print a stack trace. Ordinary lint JSON on stdout stays unchanged.
A fix writes source files. Review changes in version control before accepting them.

## Migration options

All migrators require `--source-version 0.18.x|0.19.x|0.20.x`. For `migrate`, repeat `--config`
for explicit config paths and `--source` for CSS globs; at least one selection is required for a
new run. `--resume` uses the frozen selection. The combined command uses fixed, separate state
paths and reports each phase in one JSON object. The individual migration commands accept `--report`
and `--journal` overrides. Host migration also requires `--host eslint|stylelint`. Run from the
same project root and retain the same source version/host. See
[migration reference](/reference/project/migration) for reports and recovery.

Source migration uses each file's nearest configuration, including inherited custom record tags.
Migrate legacy configuration first. An invalid governing configuration produces a review issue
without changing the source. The text API accepts an explicit `configuration`; without it, legacy
blocks outside recognized records are reported for review instead of silently skipped. Unattached
part annotations also require review, even when their syntax needs no rewrite.

The programmatic API returns data rather than terminating the process; start at
[`runLint`](/api/packages/@cssdoc/cli/functions/runLint) or
[the migration APIs](/api/packages/@cssdoc/config/migrate/).
