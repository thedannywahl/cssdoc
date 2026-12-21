# Migrate to cssdoc 1.x

For a 1.0 project, see [upgrade from cssdoc 1.0](#upgrade-from-cssdoc-1-0). To migrate a
version-controlled project using 0.18.x, 0.19.x, or 0.20.x syntax, follow the steps below. The
migrator rewrites safe cases and reports decisions that need your review. Use Node.js 26.15.1 or later.

## Install the CLI

```sh
npm install -D @cssdoc/cli
```

Keep all installed @cssdoc packages on matching versions. cssdoc 1.0 uses record-header descriptions,
kinded remarks, scoped metadata, explicit config versions, and versioned model snapshots.
`@summary`, `@usage`, `@demo`, `@category`, `@animation`, and `@tokens` are no longer current tags.

## Migrate your configs and CSS

Run from the project root. Select the version your input uses:

```sh
npx cssdoc migrate --source-version 0.20.x \
  --config cssdoc.json --source 'src/**/*.css'
```

Repeat `--config` for each legacy config in the `extends` chain and `--source` for more globs.
Select only configs or only sources when that's all you need. The command checks selections before
writing, migrates configs first, and blocks sources when a config needs review. The migrator preserves
JSONC comments, adds configVersion 1, and rewrites unambiguous tags and directives.
If your host config is static JSON/JSONC, also run:

```sh
npx cssdoc migrate-host-config .stylelintrc.json --host stylelint --source-version 0.20.x
```

Dynamic JavaScript host configs need manual changes. Replace boolean cssdoc severities with off,
warn, or error. Move linter host options `modifierConvention` and `structureIgnore` into
`cssdoc.json` as `modifierConvention` and `ruleOptions.structureIgnore`, respectively, along with
other parser/project settings.

Review legacy `@global name prose` modifier declarations and use header `{@global}` metadata
instead. The source migrator reports the unsupported `@element compact: button` form for review.

## Review and resume

Review the source diff and generated reports. Each file is migrated, unchanged, or needs-review.
Ordinary lint warnings don't determine migration status. Retain reports until all decisions are
resolved. Never discard a pending journal to get past an interrupted run.

Fix reported ambiguities, then use resolve-migration to record the actual issue IDs and updated
ranges from your report. Follow the [resolution format](/reference/project/migration#record-reviewed-changes).
If interrupted, resume before manually editing reported files:

```sh
npx cssdoc migrate --source-version 0.20.x --resume
```

Resume with the same working directory and source version; the manifest retains the selected files.
The individual `migrate-config` and `migrate-source` commands remain available. See
[migration recovery](/reference/project/migration) for journal paths, hashes, moved files,
and programmatic migration.

## Check the result

```sh
npx cssdoc lint "src/**/*.css"
```

Run your documentation build and inspect the rendered pages. Regenerate saved model.json files;
the old model isn't an accepted provider input. Update custom integrations for removed model fields
and demo hooks. See [model format](/reference/specification/model-format) and
[the publishing guide](/guide/publish/emitters).

## Source and integration changes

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

Two rules are gone in 1.0. `record-summary-conflict` went with `@summary`, and
`alias-requires-canonical` went because an `{@alias}` without a target now reports
`invalid-inline-tag`. The migrators keep settings for these rules and flag them for review; remove
them after checking the new rule's severity.

`unknown-custom-property` checks `var()` names in your
[`ruleOptions.propertyNamespaces`](/reference/project/config#ruleoptions). Set the namespaces you
own, for example `["acme"]`, to turn it on for `--acme-*` properties.

The 1.0 model doesn't contain the legacy property `defaultValue` field. Use `initialValue` for
registered or authored initial values, and regenerate saved JSON models with the current producer.
The legacy record fields `usage`, `accessibility`, `privateRemarks`, `see`, `compat`, and `demo`
are also removed. Read the corresponding `@remarks` bodies from `prose`, including their
`remarkKind` and privacy metadata, and update demo integrations for `@example`.

`@cssdoc/regex` no longer exports the runtime resolver, compilation helpers, custom escaping
helpers, or `_SOURCE` constants. Import native patterns and use their `.source` and `.flags` to
compose new expressions. Use `RegExp.escape` for literal runtime input; it requires Node 24 or a
current browser.

## Upgrade from cssdoc 1.0 {#upgrade-from-cssdoc-1-0}

Upgrade Node.js to 26.15.1 or later before updating cssdoc. Earlier Node 26 releases are affected
by the [JSON.parse security vulnerability](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability).

Upgrade model consumers before producers. A 1.1 provider reader accepts supported 1.0 snapshots as
untyped data, but a 1.0 consumer doesn't accept a 1.1 model. Generated-root records can omit
`className`; update integrations to use the record identity or host binding when no selector exists.
After upgrading, review older untracked generated pages manually: the output manifest can't identify
files it didn't track.

| Area           | Who is affected                                 | What to do                                                                                                                                                                                  |
| -------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source         | Authors documenting pseudo-elements on parts    | Qualify the part in `@pseudo`, for example `@pseudo .icon::before`; unqualified pseudo-elements belong to the record root.                                                                  |
| Config and CLI | Projects relying on ignored files being found   | Review default discovery against Git ignore rules and `.cssdocignore`. Use explicit `sources` globs for ignored project files; use `--no-ignore` for intentionally ignored CLI lint inputs. |
| Model          | Consumers of serialized models or part surfaces | Upgrade readers before writers, regenerate snapshots, and handle optional `pseudoElements` and `states` on parts.                                                                           |
| Editor tokens  | Themes or tools consuming highlighting tokens   | Update metadata styling and tag-range handling as shown below.                                                                                                                              |
| HTML output    | Custom themes or generated-markup integrations  | Review selectors against the new semantic shell and use the documented `cssdoc-` hooks and `--cssdoc-*` properties rather than incidental markup.                                           |

Explicit `sources` globs are relative to the effective config directory, including inherited
lists. The CLI's `--no-ignore` changes its lint inputs, not project discovery. See
[sources and providers](/reference/project/sources-and-providers#discovery-and-source-identity)
and [HTML themes](/guide/publish/emitters#html-and-css-support).

### Syntax highlighting integrations

| Integration                 | 1.0                                                 | 1.1                                                 | Action                                                                                                                |
| --------------------------- | --------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| LSP semantic tag range      | `component` in `@component`                         | `@component`                                        | Include the leading `@` when inspecting tag text. The token type remains `decorator`; the legend is unchanged.        |
| CodeMirror metadata payload | `cm-cssdoc-link`                                    | `cm-cssdoc-keyword`                                 | Update themes that styled metadata as a link. The keyword class also applies to other arguments.                      |
| TextMate metadata payload   | Not consistently separate from other inline content | `variable.parameter.cssdoc`                         | Add that scope to a theme if metadata needs distinct styling. `{@link}` content keeps `markup.underline.link.cssdoc`. |
| Provider argument spans     | Some undivided subjects had no argument span        | Valid undivided subjects receive an `argument` span | Handle the additional spans; existing role names are unchanged.                                                       |

For example, a CodeMirror theme that used to color a metadata value through the link class:

```css
.cm-cssdoc-link {
  color: teal;
}
```

can also style its 1.1 category. This affects other keyword arguments as well:

```css
.cm-cssdoc-link,
.cm-cssdoc-keyword {
  color: teal;
}
```
