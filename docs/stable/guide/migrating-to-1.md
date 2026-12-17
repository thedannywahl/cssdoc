# Migrate to cssdoc 1.x

For a 1.0 project, see [upgrade from cssdoc 1.0](#upgrade-from-cssdoc-10). To migrate a
version-controlled project using 0.18.x, 0.19.x, or 0.20.x syntax, follow the steps below. The
migrator rewrites safe cases and reports decisions that need your review. Use Node.js 26 or later.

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
warn, or error, and move parser/project settings into cssdoc.json.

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
programmatic migration, and the complete old-to-new mapping.

## Check the result

```sh
npx cssdoc lint "src/**/*.css"
```

Run your documentation build and inspect the rendered pages. Regenerate saved model.json files;
the old model isn't an accepted provider input. Update custom integrations for removed model fields
and demo hooks. See [model format](/reference/specification/model-format) and
[the publishing guide](/guide/publish/emitters).

## Upgrade from cssdoc 1.0

Upgrade model consumers before producers. A 1.1 provider reader accepts supported 1.0 snapshots as
untyped data, but a 1.0 consumer doesn't accept a 1.1 model. Generated-root records can omit
`className`; update integrations to use the record identity or host binding when no selector exists.
After upgrading, review older untracked generated pages manually: the output manifest can't identify
files it didn't track.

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
