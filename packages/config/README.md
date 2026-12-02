# @cssdoc/config

Load a `cssdoc.json` file into an [`@cssdoc/core`](../core) `CssDocConfiguration` — TSDoc-config, for
CSS. Model on `@microsoft/tsdoc-config`: a separate package (it needs Node and ajv) that reads the
config, validates it against a JSON schema, resolves `extends`, and applies it to a parser.

## Install

```sh
npm i -D @cssdoc/config @cssdoc/core
```

## Usage

```ts
import { CssDocConfigFile } from "@cssdoc/config";
import { parseCssDocs } from "@cssdoc/core";

const configFile = CssDocConfigFile.loadForFolder(process.cwd());
if (configFile.hasErrors) console.warn(configFile.getErrorSummary());

const model = parseCssDocs(css, { configuration: configFile.toConfiguration() });
```

## cssdoc.json

```jsonc
{
  "configVersion": 1,
  "$schema": "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
  "extends": ["./base.cssdoc.json"],
  "noStandardTags": false,
  "tagDefinitions": [
    { "tagName": "@fixture-token", "syntaxKind": "block", "allowMultiple": true },
    { "tagName": "@pattern", "syntaxKind": "record", "recordKind": "component" },
    {
      "tagName": "@audience",
      "syntaxKind": "inline",
      "metadata": {
        "parents": ["@modifier", "@example"],
        "argument": "required",
      },
    },
  ],
  "supportForTags": {
    "@since": false,
  },
  "prose": {
    "mode": "auto",
    "tags": { "@example": "markdown" },
    "remarkKinds": { "usage": "plain" },
  },
  "remarks": {
    "kinds": {
      "todo": { "visibility": "private" },
      "troubleshooting": { "enabled": true, "visibility": "public" },
    },
  },
  "membership": {
    "conflicts": "unresolved",
    "reciprocity": "infer",
  },
  "inheritance": {
    "fields": { "summary": "local-only" },
    "remarkKinds": { "troubleshooting": "prepend" },
  },
  "render": {
    "destinations": {
      "source(\"src/forms.css\")::component:button": "forms/button",
    },
  },
  "ruleOptions": {
    "propertyNameForm": "either",
    "propertyNamespaces": ["acme"],
    "sinceFormat": "semver",
  },
  "rules": {
    "missing-prose-divider": "error",
  },
  "ruleSeveritiesByTag": {
    "@remarks": { "empty-prose": "off" },
  },
}
```

| Field                 | Meaning                                                                                                                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `extends`             | Paths (local `./…` or package specifiers) to other `cssdoc.json` files to inherit from.                                                                                                                                               |
| `noStandardTags`      | Disable every built-in standard tag; only `tagDefinitions` stay supported.                                                                                                                                                            |
| `tagDefinitions`      | Custom tags: `tagName`, `syntaxKind` (`record`/`block`/`modifier`/`inline`), `allowMultiple?`, `recordKind?`, `aliasFor?`; inline tags may define header `metadata.parents` and `metadata.argument` (`none`, `optional`, `required`). |
| `supportForTags`      | Enable/disable specific tags by name.                                                                                                                                                                                                 |
| `prose`               | Select `plain`, `markdown` (default), or `auto` interpretation, with tag and remark-kind overrides.                                                                                                                                   |
| `remarks`             | Enable custom remark kinds and set per-kind output visibility; `null` resets inherited settings.                                                                                                                                      |
| `membership`          | Resolve membership claims with `conflicts` (`unresolved`, `prefer-child`, `prefer-unique-parent`) and `reciprocity` (`infer`, `require`). Omitted fields use the documented defaults; `null` resets to those defaults.                |
| `inheritance`         | Set merge policies by prose field or remark kind. Unset single-value fields default to `fill`; repeatable prose defaults to `append`. `null` restores the applicable default.                                                         |
| `render.destinations` | Map a record reference to a portable, extensionless output slug. Values use lowercase, hyphenated path segments; entries merge across `extends`, and `null` resets an entry or the map.                                               |
| `ruleOptions`         | Set tag-order entries, property-name policy, property namespaces, and accepted `@since` format. Arrays replace inherited lists.                                                                                                       |
| `rules`               | Set general rule severities (`off`, `warn`, `error`); `null` clears inherited explicit values.                                                                                                                                        |
| `ruleSeveritiesByTag` | Set rule severities for canonical tags; aliases resolve after config inheritance. Matching file overrides accept the same shape.                                                                                                      |

`ruleOptions.tagOrder` accepts `remarks`, `remarks.<kind>`, `example`, and
`example.<label>` entries. A specific kind or label overrides its parent entry; unlisted blocks
don't constrain ordering. Custom `@since` patterns must match the complete identifier.
`ruleOptions.propertyNameForm` accepts `either`, `prefixed`, or `bare`; bare names are normalized
with `--`. Each `propertyNamespaces` entry requires the decoded canonical name to start with
`--<namespace>-` and contain a suffix.

Custom inline tags are available in prose by default. To use one as header metadata, list the
canonical parent tags that support metadata headers and select an argument rule: `none` accepts a
flag, `optional` accepts either form, and `required` requires non-whitespace argument text. Parent
aliases resolve to their canonical tags; unknown, unsupported, or canonically duplicated parents
invalidate that definition. Header metadata uses these constraints without changing prose usage.
For lint configuration, same-layer tag-specific severities take precedence over general severities;
a later layer's general severity supersedes an earlier tag-specific severity. `null` clears an
inherited tag map, tag entry, or rule entry.

Remark-kind overrides take precedence over tag overrides, then the global mode. Use `null` to clear
an inherited setting. Full core records the effective mode on extracted prose; lite always uses
`plain`. Emitter integration is still in progress.

The built-in kinds are `usage`, `compat`, `a11y`, `see`, `todo`, `deprecation`, and `alias`. `todo`
remarks are private by default; other kinds are public. Custom kinds must be enabled explicitly under
`remarks.kinds`.

`loadForFolder` walks up from a folder to the nearest `cssdoc.json`. A missing file yields a
`fileNotFound` instance (not an error); a malformed one collects messages on `getErrorSummary()`
instead of throwing. `createConfigLoader()` returns a loader that caches valid configurations, refreshes them when a
config or inherited layer changes, and throws with the error summary for an invalid config or
inherited layer. It discovers newly added or removed nearer configs on each lookup.

## Migrating a config

Import the migration APIs from `@cssdoc/config/migrate`.

The supported source versions are `0.18.x`, `0.19.x`, and `0.20.x`. Older releases are rejected.
For 0.18 and 0.19 source, the directive migrator also converts legacy record, selector, stage, and
visibility aliases. It flags `@layout` and ambiguous metadata for review.
For all supported source versions, it renames `@category`, `@noextend`, `@cssproperty`, `@tokens`,
`@animation`, and `@responsive` to their 1.0 names. The config migrator also renames their
tag-scoped severity keys and reports conflicting declarations for review.

`migrateConfigText(source, { sourceVersion: "0.20.x", path })` returns proposed JSONC and a
versioned report without writing files. It adds `configVersion: 1` as the first property, pins
cssdoc-hosted schema URLs to the migrating package's release, and leaves custom schema URLs intact.
It preserves JSONC comments and converts legacy
example-filter `null` values to `"all"`. It also renames `private-member-orphaned` in global and
file-scoped rule maps, reporting conflicting old and new severities instead of choosing one. It
marks ambiguous `demo` sections, section names whose 1.0 renderer conversion isn't available yet,
and settings rejected by the 1.0 schema for review without discarding them; for example, legacy
JSON example filters and removed rule IDs need manual mapping. Inspect the report before writing the
proposed content. `migrateCssDocDirectivesText(source, { sourceVersion: "0.20.x", path })` applies only
one-to-one source-directive rule renames that preserve suppression scope. It leaves tag-scoped
legacy names unchanged and reports them, along with unknown rule names, for review. Both text
migration functions preserve their input format and return source ranges for unresolved issues.
`migrateCssDocDirectiveFiles({ root, files, sourceVersion })` applies the directive migration
through its own atomic journal and report, with the same resume and edit-detection behavior as
config migration.
`parseCssDocConfigMigrationReport(json)` validates
saved report versions, file paths, hashes, issue codes, and status/hash consistency before accepting
the data. Pass a parsed file entry back as `previousFile` to preserve unresolved issues on a no-op
rerun, resume from its before hash, or report `file-changed` if neither recorded hash matches. These
text APIs don't write files. `migrateConfigFiles({ root, files, sourceVersion })` applies the same
conversion to project-relative paths, writes each changed file atomically, and persists
`.cssdoc-migration-report.json` plus a pending `.cssdoc-migration-journal.json` before making file
changes. If either state file already exists, pass `resume: true`; the runner validates saved state,
reconciles file hashes without overwriting edits, finalizes the report, and removes the journal.
Unresolved files remain in the report for later review. Inputs with invalid UTF-8 are reported as
read failures and left unchanged. If a pending journal exists, explicitly selected additional files
are migrated after the journal is recovered.

The config migrator moves `structureIgnore` into `ruleOptions.structureIgnore`. It combines legacy
inherited lists before writing a replacement list and records the rewrite in `changes`. The file
runner snapshots inherited config hashes and original list operations, including across resumed runs.
Select the configs in the extends chain for migration as well. If a parent changes, its legacy
operation isn't available, or a reset can't be preserved, the affected file needs review and stays
unchanged. For the text API, supply the effective legacy list as `inheritedStructureIgnore` when
the config extends another file; otherwise the API reports the unresolved conversion.

After manually resolving an issue, call `recordCssDocConfigMigrationResolution(report, resolution)`
with the edited file contents, resolved issue IDs, and a new range or `null` for every issue that
remains. Persist the returned report, then run `migrateConfigFiles({ root, sourceVersion: "0.20.x",
resume: true })`. This updates the file fingerprints while retaining unresolved issues and their
reviewed locations.
The CLI also provides `cssdoc resolve-migration` to record a reviewed file in a saved report.

## Provider models

`resolveProviders(configFile)` loads the providers declared in `cssdoc.json`. CSS providers use their
own configuration; JSON providers require a versioned model snapshot.
The loader validates every entry with the ArkType definitions in `@cssdoc/core/schema` before applying
prefix rewrites or registering cross-links. Invalid models contribute no entries or links and
produce a message with the provider path and schema error location. Other providers still load.
The result's `sourcePaths` lists resolved absolute inputs, including inputs that failed to load.
`resolveProvidersOrThrow(configFile)` rejects a resolution with any messages, for hosts that can't
lint reliably with an incomplete provider set.

`loadProject(configFile)` indexes the configured sources separately, resolves inheritance and prose
links, and returns source-aware lookups and resolution outcomes. Its records are an authoring view:
apply public projection with the returned `lookupFor` before publishing them. Nested provider
provenance that can't be mapped into the consumer's scope is rejected.

## License

MIT
