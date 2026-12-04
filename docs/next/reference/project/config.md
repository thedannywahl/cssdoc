# Configuration

`cssdoc.json` and `cssdoc.jsonc` configure a project. Both accept JSONC comments and trailing commas.
Every layer must declare `"configVersion": 1`. Unknown top-level and nested properties are errors.
Start with [Configure cssdoc](/guide/setup/config); use the tables below to find the complete rules.

## Field index

| Field                 | Accepted value / default                      | Details                                                                          |
| --------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| `$schema`             | Editor schema URL                             | [Editor validation](#editor-validation)                                          |
| `configVersion`       | Required `1`                                  | Each inherited file is checked independently                                     |
| `extends`             | Array of local paths/package specifiers       | [Inheritance](#inheritance)                                                      |
| `sources`             | String array, null; default CSS discovery     | [Sources](#sources)                                                              |
| `noStandardTags`      | Boolean/null; false                           | [Parsing configuration](/reference/project/config-parsing#tags)                  |
| `tagDefinitions`      | Custom tag definitions                        | [Parsing configuration](/reference/project/config-parsing#tagdefinitions)        |
| `supportForTags`      | Tag → boolean/null; map can be null           | [Parsing configuration](/reference/project/config-parsing#supportfortags)        |
| `stages`              | Ordered add/remove arrays                     | [Stages](/reference/project/config-parsing#stages)                               |
| `modifierConvention`  | bem/rscss/bare/object/null; bem               | [Conventions](/reference/project/config-parsing#modifierconvention)              |
| `inlineComments`      | append/prepend/replace/ignore/null; append    | [Member comments](/reference/project/config-parsing#inlinecomments)              |
| `prose`               | Global/tag/kind mode overrides or null        | [Prose](/reference/project/config-parsing#prose)                                 |
| `remarks`             | Kind enablement and visibility or null        | [Remark kinds](/reference/project/config-parsing#remarks)                        |
| `inheritance`         | Field/kind policies or null                   | [Prose inheritance](/reference/project/config-parsing#documentation-inheritance) |
| `membership`          | Conflict/reciprocity policy or null           | [Membership](/reference/project/config-parsing#membership)                       |
| `globalPrecedence`    | base/global/null; base                        | [Global precedence](/reference/project/config-parsing#globalprecedence)          |
| `providers`           | Source/model provider array                   | [Providers](#providers)                                                          |
| `rules`               | Rule → off/warn/error/null; map can be null   | [Lint configuration](/reference/project/config-lint#rules)                       |
| `ruleSeveritiesByTag` | Tag → rule severity map/resets                | [Tag scopes](/reference/project/config-lint#ruleseveritiesbytag)                 |
| `overrides`           | File-glob policy array/null                   | [Overrides](/reference/project/config-lint#overrides)                            |
| `ruleOptions`         | Rule behavior families/null                   | [Rule options](/reference/project/config-lint#ruleoptions)                       |
| `naming`              | Component/part naming policies/null           | [Naming](/reference/project/config-lint#naming)                                  |
| `render`              | Presentation/destination/filter defaults/null | [Render configuration](/reference/project/config-render)                         |

## Editor validation

Use `https://cssdoc.dev/schemas/next/cssdoc.schema.json` for the preview. The schema describes
configuration, not the published model. Schema validation catches shape errors; the loader also
checks semantic constraints, such as aliases, tag-scoped rules, and duplicate provider IDs.

## Sources

Globs resolve from the config that declares them. A list replaces an inherited list; `[]` selects
no sources, and `null` restores discovery. Omission inherits. Default discovery includes CSS and
skips hidden, dependency, build, and nested-project directories. Select Vue/JS/Markdown files
explicitly. See [sources and providers](/reference/project/sources-and-providers).

The nearest config governs a file. `CssDocConfigFile.loadForFolder` returns a `fileNotFound` instance
when none exists; invalid configs expose errors through `getErrorSummary()`. A cached
`createConfigLoader` refreshes when files/inherited layers change and rejects invalid configs.
CLI/linter hosts stop on invalid configs or unavailable providers. Editors report errors and can
retain partial context; results aren't a substitute for a clean project check.

## Inheritance

`extends` entries resolve from the declaring file; files/package exports must exist. Parents apply
in order before the current layer. Shared ancestors in a diamond apply once. Missing layers and
cycles are errors. Providers are local to their config and aren't inherited.

| Authored value        | Effective behavior                                                         |
| --------------------- | -------------------------------------------------------------------------- |
| Omitted               | Preserve the inherited explicit value                                      |
| `null` where accepted | Clear an inherited explicit value; apply the appropriate default afterward |
| Empty object          | Keep inherited fields unless that setting specifies otherwise              |
| List                  | Replace the inherited list, except override blocks                         |
| Empty list            | Select no items, except `overrides: []` retains inherited blocks           |
| `overrides: null`     | Clear inherited overrides                                                  |

Rules, naming, prose/kind policies, and render maps merge by field. Each layer's matching file
overrides apply after that layer's general policy; later layers apply afterward. Defaults apply
after authored merges, so an inherited default doesn't mask a later reset. A tag-specific severity
wins over general severity within its layer; later matching layers still take precedence.

## Providers

Each provider has `path`, optional `id`, `baseHref`, and `prefix` (`from`, optional `to`/`isRegExp`).
Use explicit unique IDs for provider-qualified references. Read the full
[source/provider contract](/reference/project/sources-and-providers) for source keys, errors, globs,
prefix rewriting, supported model revisions, and completeness.

## Legacy anchors

These links preserve navigation from earlier preview pages while the settings have focused homes.

<span id="configversion"></span>
<span id="tags"></span>
<span id="nostandardtags"></span>
<span id="tagdefinitions"></span>
<span id="supportfortags"></span>
<span id="stages"></span>
<span id="modifierconvention"></span>
<span id="inlinecomments"></span>
<span id="globalprecedence"></span>
<span id="documentation-inheritance"></span>

[Tag, selector, prose, stage, and relationship settings](/reference/project/config-parsing).

<span id="lint-rules"></span>
<span id="rules"></span>
<span id="ruleseveritiesbytag"></span>
<span id="overrides"></span>
<span id="ruleoptions"></span>
<span id="naming"></span>
<span id="ruleoptions-structureignore"></span>

[Rule severities, overrides, naming, and rule options](/reference/project/config-lint).

<span id="render-options"></span>
<span id="example-filtering"></span>
<span id="sections-and-structure-views"></span>

[Render defaults, sections, examples, and destinations](/reference/project/config-render).

## Complete JSON Schema

<<< @/../schemas/cssdoc.schema.json{json}
