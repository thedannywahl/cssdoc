# Migrate to cssdoc 1.0

Upgrade a version-controlled project using 0.18.x, 0.19.x, or 0.20.x syntax. The migrator rewrites
safe cases and reports decisions that need your review. Use Node.js 26 or later.

## Install the beta CLI

```sh
npm install -D @cssdoc/cli@1.0.0-beta.1
```

Keep all installed @cssdoc packages on this version. This beta uses record-header descriptions,
kinded remarks, scoped metadata, explicit config versions, and versioned model snapshots.
`@summary`, `@usage`, `@demo`, `@category`, `@animation`, and `@tokens` are no longer current tags.

## Migrate your configs and CSS

Run from the project root. Select the version your input uses:

```sh
npx cssdoc migrate-config cssdoc.json --source-version 0.20.x
npx cssdoc migrate-source src/components.css --source-version 0.20.x
```

Include configs in the extends chain. The migrator preserves JSONC comments, adds configVersion 1,
and rewrites unambiguous tags and directives. If your host config is static JSON/JSONC, also run:

```sh
npx cssdoc migrate-host-config .stylelintrc.json --host stylelint --source-version 0.20.x
```

Dynamic JavaScript host configs need manual changes. Replace boolean cssdoc severities with off,
warn, or error, and move parser/project settings into cssdoc.json.

## Review and resume

Review the source diff and generated reports. Each file is migrated, unchanged, or needs-review.
Ordinary lint warnings don't determine migration status. Retain reports until all decisions are
resolved. Never discard a pending journal to get past an interrupted run.

Fix reported ambiguities, then use resolve-migration to record the actual issue IDs and updated
ranges from your report. Follow the [resolution format](/reference/project/migration#record-reviewed-changes).
If interrupted, resume before manually editing reported files:

```sh
npx cssdoc migrate-source --source-version 0.20.x --resume
```

Resume with the same working directory, source version, and host. See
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
