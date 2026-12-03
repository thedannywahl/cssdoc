---
outline: 2
---

# Configuration

`cssdoc.json` and `cssdoc.jsonc` configure tag parsing, lint rules, providers, and rendered output.
The [configuration guide](/guide/setup/config) shows common setups; this page documents every field accepted
by the schema.

## Field index

| Field                                       | Type                                                     | Default    | Purpose                                                                    |
| ------------------------------------------- | -------------------------------------------------------- | ---------- | -------------------------------------------------------------------------- |
| [`$schema`](#editor-validation)             | `string`                                                 | —          | Schema URL for editor validation and completion.                           |
| [`configVersion`](#configversion)           | `1`                                                      | required   | Reject configs from incompatible schema versions.                          |
| [`extends`](#inheritance)                   | `string[]`                                               | —          | Inherit settings from files or package exports.                            |
| [`sources`](#sources)                       | `string[] \| null`                                       | discovery  | Select project source files by config-relative globs.                      |
| [`noStandardTags`](#nostandardtags)         | `boolean \| null`                                        | `false`    | Start without the standard tag vocabulary; `null` restores the default.    |
| [`tagDefinitions`](#tagdefinitions)         | `object[]`                                               | —          | Add custom tags.                                                           |
| [`supportForTags`](#supportfortags)         | `object \| null`                                         | —          | Enable or disable individual tags; `null` clears inherited overrides.      |
| [`stages`](#stages)                         | `object`                                                 | Built-ins  | Add or remove release-stage names across config layers.                    |
| [`modifierConvention`](#modifierconvention) | `preset` or `object \| null`                             | `bem`      | Recognize modifiers, parts, and states from selectors.                     |
| [`inlineComments`](#inlinecomments)         | `"append" \| "prepend" \| "replace" \| "ignore" \| null` | `append`   | Combine a member's CSS comment with its tag prose.                         |
| [`inheritance`](#documentation-inheritance) | `object \| null`                                         | Per field  | Set documentation inheritance policies by field or remark kind.            |
| [`globalPrecedence`](#globalprecedence)     | `"base" \| "global" \| null`                             | `base`     | Choose which modifier wins when a global and explicit definition conflict. |
| [`providers`](#providers)                   | `object[]`                                               | —          | Consume records from another stylesheet or published model.                |
| [`rules`](#rules)                           | `object \| null`                                         | Per rule   | Set lint rule severities.                                                  |
| [`overrides`](#overrides)                   | `object[] \| null`                                       | —          | Set lint severities and policies for matching file globs.                  |
| [`ruleOptions`](#ruleoptions)               | `object \| null`                                         | Per option | Tune behavior shared by lint rules.                                        |
| [`naming`](#naming)                         | `object \| null`                                         | —          | Enforce naming conventions for component and part classes.                 |
| [`render`](#render-options)                 | `object \| null`                                         | Per option | Set defaults for generated pages and editor hovers.                        |

Unknown top-level and nested properties aren't allowed. See the [complete schema](#complete-json-schema)
for exact constraints.

### Documentation inheritance

`inheritance.remarkKinds` selects how each named `@remarks` kind combines with a base record's
remarks. `append` puts the base first, `prepend` puts the local remarks first, `local-if-present`
uses the local remarks when present, and `local-only` never inherits that kind. The default is
`append`; these policies apply independently of `inheritance.fields.prose`. Set an entry to `null`
to restore its default.

### `configVersion`

Every config file must set `"configVersion": 1`. The loader validates each file in an `extends` chain
independently and rejects missing or unsupported versions instead of treating them as empty settings.

### `sources`

`sources` is an ordered list of globs relative to the governing config directory. Later lists
replace inherited lists; `[]` selects no files, and `null` restores default discovery. Discovery
includes CSS files but skips hidden directories, `node_modules`, `dist`, `build`, and subtrees with
their own cssdoc config. Explicit globs can select files in those directories.

The `discoverProjectSources` API reads this setting. `loadProject` indexes the selected files and
providers and resolves project-wide inheritance and references. Lint hosts, the language server, and
the TypeDoc plugin use the configured project scope. A missing or invalid governing config produces
an incomplete scope rather than a complete project.

For programmatic use, `CssDocConfigFile.loadForFolder` searches for the nearest config. A missing
file returns a `fileNotFound` instance; invalid files collect errors accessible through
`getErrorSummary()`. `createConfigLoader()` caches valid configurations, refreshes them when a
config or inherited layer changes, and throws for an invalid config. It also discovers newly added
or removed nearer configs.

## Editor validation

Add the published schema to your config to get validation and completion in your editor:

```jsonc
{
  "configVersion": 1,
  "$schema": "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
}
```

Both file names accept comments and trailing commas. Use `cssdoc.jsonc` to make that format explicit.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Basic setup]
{
  "configVersion": 1,
  "$schema": "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
  // Require a summary for every documented record
  "rules": { "missing-summary": "warn" },
}
```

```jsonc [With custom tags and rules]
{
  "configVersion": 1,
  "$schema": "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
  // Add a custom @author tag for author information
  "tagDefinitions": [
    {
      "tagName": "@author",
      "syntaxKind": "block",
    },
  ],
  // Configure rule severities
  "rules": {
    "missing-summary": "off", // Allow components without summaries
    "unknown-custom-property": "warn", // Warn about undocumented --acme-* properties
  },
  "ruleOptions": { "propertyNamespaces": ["acme"] },
}
```

```jsonc [With providers and naming]
{
  "configVersion": 1,
  "$schema": "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
  // Consume documentation from vendor stylesheets
  "providers": [
    {
      "path": "./vendor/external.css",
      "baseHref": "https://example.com/api/",
    },
  ],
  // Enforce naming conventions
  "naming": {
    "component": "pascalCase",
    "part": "camelCase",
  },
}
```

```jsonc [With render defaults]
{
  "configVersion": 1,
  "$schema": "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
  // Configure output rendering defaults
  "render": {
    "includeInternal": false, // Hide internally-marked records
    "structureView": "diagram", // Show component structure as a diagram
    "baseHref": "https://docs.example.com/", // Base URL for documentation links
  },
}
```

:::

</details>

## Inheritance

`extends` accepts paths to other config files or package specifiers resolved from the declaring file.
Extended configs apply first; fields in the current file override them. Rule severities, naming,
`ruleOptions`, and render settings merge with the current file taking precedence. Structure-ignore
arrays replace inherited arrays, while rule overrides are appended and evaluated in order. `providers` belong to
the current config and aren't inherited. A shared ancestor in an inheritance diamond applies once,
before its descendants. Missing extended files and circular references produce configuration errors.
For each layer, matching file overrides apply after that layer's general rules; later layers then
take precedence, even over matching overrides from earlier layers. Rule option families merge by
field, so an empty family object doesn't clear inherited settings. The CLI and linter plugins stop
on invalid configurations or unavailable providers instead of linting with partial context; the
language server reports configuration and provider errors in its log.

### Basic extends

You can extend from local config files or published npm packages. When you extend, the base config loads first, then your config overrides or adds to it. Use multiple extends to layer configs in order of precedence.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [base.cssdoc.json]
{
  "configVersion": 1,
  "rules": { "missing-summary": "warn", "undocumented-surface": "warn" },
}
```

```jsonc [cssdoc.json]
{
  "configVersion": 1,
  "extends": ["./base.cssdoc.json"],
  "rules": { "missing-summary": "error" },
}
```

:::

</details>

Save both files in the same directory. A missing summary now reports an error, and an undocumented
part still reports a warning from the base config.

For several layers, list the files in application order. Each entry must exist, and a package
specifier must point to a JSON config exported by that package.

```jsonc
{
  "configVersion": 1,
  // Create cssdoc.local.json with any additional settings, or {} as a starting point.
  "extends": ["./base.cssdoc.json", "./cssdoc.local.json"],
  "rules": { "unknown-modifier": "error" },
}
```

### Merge behavior

Most config fields merge with inherited values rather than replace them completely. When you specify a field, it overrides the inherited value for that specific key, but other keys from the base config are preserved. This applies to `rules`, `naming`, `ruleOptions`, and `render`.

For optional scalar settings, `null` clears the inherited value and restores the built-in default.
For example, `modifierConvention: null` restores BEM and `inlineComments: null` restores `append`.
Omitting either field keeps the inherited setting.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Rules and render merge]
{
  "configVersion": 1,
  // Base config has:
  // "rules": { "unknown-part": "warn", "missing-summary": "off" }
  // "render": { "structureView": "both", "baseHref": "..." }

  "extends": ["./base.json"],

  // These fields MERGE with inherited ones:
  "rules": {
    "unknown-part": "error", // Overrides inherited value
    // "missing-summary" from base is kept
  },
  "render": {
    "structureView": "diagram", // Overrides inherited value
    // "baseHref" from base is kept
  },
}
```

:::

</details>

### Special merge behaviors

`overrides` are appended across layers and evaluated in declaration order. List-valued rule options
replace inherited lists; an empty array selects no entries, and `null` resets to the default.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Structure ignore replaced]
{
  "configVersion": 1,
  // Base config has:
  // "ruleOptions": { "structureIgnore": ["bootstrap-*", "vendor-*"] }

  "extends": ["./base.json"],

  "ruleOptions": {
    "structureIgnore": ["material-*"],
  },
  // Result: ["material-*"]
}
```

```jsonc [Rule overrides appended]
{
  "configVersion": 1,
  // Base config has overrides for "src/**/*.css"

  "extends": ["./base.json"],

  // Overrides are APPENDED and evaluated in order:
  "overrides": [
    {
      "files": "experimental/**/*.css",
      "rules": { "structure-unknown-selector": "warn" },
    },
    // Later matches override earlier ones
  ],
}
```

:::

</details>

## Tags

### `noStandardTags`

The standard vocabulary is enabled by default. Set `noStandardTags` to `true` to start with
custom definitions only. Use `false` to re-enable standard tags inherited as disabled, or `null` to
reset to the default. Use [`supportForTags`](#supportfortags) to enable individual standard tags in
that configuration.

### `tagDefinitions`

Each definition requires `tagName` and `syntaxKind`.

| Property        | Type                                            | Purpose                                                                                                             |
| --------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `tagName`       | string                                          | Tag name, with or without the leading `@`; it must start with a letter and may contain letters, digits, or hyphens. |
| `syntaxKind`    | `"record" \| "block" \| "modifier" \| "inline"` | How the parser reads the tag.                                                                                       |
| `allowMultiple` | boolean                                         | Allow the tag to appear more than once in a comment.                                                                |
| `recordKind`    | `"component" \| "utility" \| "declaration"`     | Record category for a custom record tag.                                                                            |
| `aliasFor`      | string                                          | Identify the tag this custom tag aliases.                                                                           |

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Custom block tag]
{
  "configVersion": 1,
  "tagDefinitions": [
    {
      "tagName": "@author",
      "syntaxKind": "block", // Standalone block at the end of a doc comment
    },
  ],
}
```

```jsonc [Custom record tag]
{
  "configVersion": 1,
  "tagDefinitions": [
    {
      "tagName": "@widget",
      "syntaxKind": "record", // Marks a new record (like @component)
      "recordKind": "component", // Treat as a component type
      "allowMultiple": false,
    },
  ],
}
```

```jsonc [Custom inline tag]
{
  "configVersion": 1,
  "tagDefinitions": [
    {
      "tagName": "@audience",
      "syntaxKind": "inline", // Can appear inline in prose
      "allowMultiple": true, // Can be used multiple times
    },
  ],
}
```

```jsonc [Tag aliasing]
{
  "configVersion": 1,
  "tagDefinitions": [
    {
      "tagName": "@deprecated-reason",
      "syntaxKind": "block",
      "aliasFor": "@deprecated", // This tag is an alias for @deprecated
    },
  ],
}
```

:::

</details>

### `supportForTags`

Use tag names as keys and booleans as values. Set a standard tag to `false` to disable it or `true` to
enable it. A `null` value resets that tag to its default support state, and `supportForTags: null`
resets every tag. Omitting the field or using an empty object preserves inherited overrides.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Disable specific tags]
{
  "configVersion": 1,
  "supportForTags": {
    "example": false, // Don't process @example tags
    "remarks": false, // Don't process @remarks tags
  },
}
```

```jsonc [Re-enable disabled tags]
{
  "configVersion": 1,
  "noStandardTags": true, // Disable all standard tags by default
  "supportForTags": {
    "component": true, // But enable component records
    "modifier": true, // And @modifier
    "csspart": true, // And @csspart
  },
}
```

:::

</details>

### `stages`

The default release stages are `alpha`, `beta`, `experimental`, and `stable`. Add custom stages or
remove inherited and built-in stages with ordered operations:

```jsonc
{
  "configVersion": 1,
  "stages": {
    "add": ["preview"],
    "remove": ["experimental"],
  },
}
```

Each stage name must match `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` and is case-sensitive. Config layers
apply additions and removals in order, so a later layer can restore a removed stage. A layer can't
add and remove the same name.

## CSS interpretation

### `modifierConvention`

Choose a preset or supply a custom convention:

Use `null` to reset an inherited convention to the default BEM preset.

```jsonc
{
  "configVersion": 1,
  "modifierConvention": "bem",
  // Or describe a custom convention:
  // "modifierConvention": {
  //   "structure": "chained",
  //   "separator": "-",
  //   "elementSeparator": "__",
  //   "statePrefixes": ["is-", "has-"]
  // }
}
```

The built-in presets are `bem`, `rscss`, and `bare`. A custom convention accepts:

| Property             | Type                                   | Purpose                                                                                                 |
| -------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `structure`          | `"chained" \| "suffix" \| "attribute"` | Selector form used for modifiers.                                                                       |
| `separator`          | `string` or `string[]`                 | Modifier separator or separators.                                                                       |
| `elementSeparator`   | `string` or `string[]`                 | BEM-style element delimiter; matching classes become parts.                                             |
| `statePrefixes`      | `string[]`                             | Class prefixes that identify states, such as `is-` and `has-`.                                          |
| `statePseudoClasses` | `string[]`                             | Native pseudo-classes to treat as states. Supplying this replaces the built-in set.                     |
| `pseudoElements`     | `string[]`                             | Native pseudo-elements to document, without the leading `::`. Supplying this replaces the built-in set. |
| `propValue`          | `boolean`                              | Split modifier names into property and value segments.                                                  |
| `propValueSeparator` | `string`                               | Separator between those segments when `propValue` is enabled.                                           |

`structure` and `separator` are required for a custom object. The preset defaults to BEM when omitted.

#### Presets

Use a built-in preset for conventions matching popular CSS naming systems:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [BEM preset (default)]
{
  "configVersion": 1,
  // Block Element Modifier: component__part--modifier
  "modifierConvention": "bem",
}
```

```jsonc [RSCSS preset]
{
  "configVersion": 1,
  // Reasonable System for CSS Structure: component -child -modifier
  "modifierConvention": "rscss",
}
```

```jsonc [Bare preset]
{
  "configVersion": 1,
  // .component.modifier
  "modifierConvention": "bare",
}
```

:::

</details>

#### Custom conventions

Define custom naming conventions by specifying structure, separators, and prefixes:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Chained modifiers]
{
  "configVersion": 1,
  "modifierConvention": {
    "structure": "chained", // .component.-featured
    "separator": "-", // Chained modifier separator
    "elementSeparator": "__", // Elements as component__part
    "statePrefixes": ["is-", "has-"], // State prefixes
  },
}
```

```jsonc [Suffix structure]
{
  "configVersion": 1,
  "modifierConvention": {
    "structure": "suffix", // Modifiers appear as .component--modifier
    "separator": "--", // Suffix separator
    "statePrefixes": ["state-"], // Treat state- prefix as a state
  },
}
```

```jsonc [Property-value modifiers]
{
  "configVersion": 1,
  "modifierConvention": {
    "structure": "chained",
    "separator": "-",
    "propValue": true,
    "propValueSeparator": "-", // .component.-color-blue gives prop "color" and value "blue"
  },
}
```

:::

</details>

### `inlineComments`

Use `null` to reset an inherited setting to `append`.

Choose how an ordinary CSS comment on a member rule combines with prose from its doc tag:

- `append` adds the comment after the tag prose (default).
- `prepend` adds it before the tag prose.
- `replace` uses the comment instead of the tag prose.
- `ignore` discards the member comment for documentation.

<details>
<summary>Show examples</summary>

Given this CSS with both a tag and a member comment:

```css
/**
 * @modifier hover - Shows on hover.
 */
.button--hover {
  /* Sets the highlight color. */
  color: highlight;
}
```

::: code-group

```jsonc [append (default)]
{
  "configVersion": 1,
  // Result: "Shows on hover. Sets the highlight color."
  "inlineComments": "append",
}
```

```jsonc [prepend]
{
  "configVersion": 1,
  // Result: "Sets the highlight color. Shows on hover."
  "inlineComments": "prepend",
}
```

```jsonc [replace]
{
  "configVersion": 1,
  // Result: "Sets the highlight color."
  "inlineComments": "replace",
}
```

```jsonc [ignore]
{
  "configVersion": 1,
  // Result: "Shows on hover."
  "inlineComments": "ignore",
}
```

:::

</details>

### `globalPrecedence`

Choose how to resolve a modifier defined both explicitly and with `@global`:

- `base` lets the explicit modifier take precedence (default).
- `global` lets the global modifier take precedence.

An omitted value inherits from extended configs. Set it to `null` to clear an inherited value;
if no explicit value remains, `base` is used.

<details>
<summary>Show examples</summary>

Given this CSS with both a global and explicit modifier:

```css
/**
 * @component button
 * @global hover Rendered when hovering anywhere on the button.
 */
.button {
}

/**
 * @modifier hover
 * Shows when hovering over the primary variant.
 */
.button--primary:hover {
}
```

::: code-group

```jsonc [base (default)]
{
  "configVersion": 1,
  // Explicit .button--primary:hover takes precedence over global hover
  "globalPrecedence": "base",
}
```

```jsonc [global]
{
  "configVersion": 1,
  // Global hover takes precedence; explicit definition flagged as conflict
  "globalPrecedence": "global",
}
```

:::

</details>

## Providers

Each `providers` entry requires `path`. It may point to a source stylesheet or a published `model.json`.
Relative paths beginning with `.` resolve from the config file; package specifiers use Node resolution.
Published models must be versioned snapshots. This prerelease accepts
`modelSchemaVersion: "1.0.0-preview.13"` and rejects legacy arrays, unversioned `{ "entries": ... }`
wrappers, and unsupported revisions with a regeneration message.
Source provenance in a published model must use portable, project-relative keys with `/` separators;
absolute paths and traversal segments are rejected.

| Property   | Type   | Purpose                                                             |
| ---------- | ------ | ------------------------------------------------------------------- |
| `id`       | string | Unique lowercase, hyphenated provider identity.                     |
| `path`     | string | Source stylesheet or published model.                               |
| `baseHref` | string | URL prefix for links to the provider's rendered pages.              |
| `prefix`   | object | Rewrite the provider's base-class prefix before records are merged. |

Provider IDs are validated when supplied. `resolveProviders` exposes records and availability by ID
through `byId`, and `sourcePaths` lists resolved absolute inputs, including inputs that failed to
load. Invalid models contribute no entries and produce an error message; other providers still load.
`resolveProvidersOrThrow` rejects any resolution with messages. `loadProject` resolves
provider-qualified references and returns an authoring view; apply public projection with the
project's `lookupFor` before publishing records.

`prefix` requires `from` and accepts `to` and `isRegExp`. `from` is a literal prefix unless
`isRegExp` is `true`, in which case it is a regular-expression source anchored at the start of the class
name. `to` is used verbatim; no separator is inserted. Omit it or use an empty string to strip the
prefix.

### Consuming sources

Load documentation from stylesheets or precompiled models in your project or from npm packages:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Local stylesheet]
{
  "configVersion": 1,
  "providers": [
    {
      "path": "./styles/base.css", // Relative path from config file
    },
  ],
}
```

```jsonc [Package stylesheet]
{
  "configVersion": 1,
  "providers": [
    {
      "path": "@company/ui-kit/styles.css", // npm package path
      "baseHref": "https://docs.company.com/ui-kit/", // URL prefix for links
    },
  ],
}
```

```jsonc [Published model]
{
  "configVersion": 1,
  "providers": [
    {
      "path": "@cssdoc/defaults/model.json", // Precompiled model from package
    },
  ],
}
```

:::

</details>

### Prefix rewriting

Transform class name prefixes before merging documentation from providers:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Literal prefix rewrite]
{
  "configVersion": 1,
  "providers": [
    {
      "path": "./vendor/external.css",
      "prefix": {
        "from": "vendor-", // Find this prefix
        "to": "my-", // Replace with this
      },
    },
  ],
}
```

```jsonc [Strip prefix]
{
  "configVersion": 1,
  "providers": [
    {
      "path": "./vendor/theme.css",
      "prefix": {
        "from": "theme_", // Find this prefix
        // Omit "to" to remove the prefix entirely
      },
    },
  ],
}
```

```jsonc [Regex prefix rewrite]
{
  "configVersion": 1,
  "providers": [
    {
      "path": "./vendor/icons.css",
      "prefix": {
        "from": "^icon[A-Z]", // Match: iconArrow, iconSearch, etc.
        "to": "icon-", // Replace with: icon-arrow, icon-search
        "isRegExp": true, // Treat "from" as a regex pattern
      },
    },
  ],
}
```

:::

</details>

## Lint rules

### `rules`

Set any supported rule to `off`, `warn`, or `error`. Unspecified rules use their defaults.
See the [rule index](/reference/project/lint#rule-index) for each rule's default and what triggers it.
Set a rule to `null` to clear its inherited explicit severity and use its default. Set `rules` to
`null` to clear all earlier explicit severities.

### `ruleSeveritiesByTag`

Apply a rule severity only to diagnostics associated with one authored tag. Keys are canonical tag
names without `@`; aliases resolve before merging. These settings follow config inheritance and file
override order like `rules`. Each rule must support tag-scoped settings and report for the selected
block tag; invalid combinations are configuration errors. A tag-scoped severity takes precedence
over the general severity for that diagnostic, and `null` resets an inherited tag-specific setting.
ESLint and Stylelint rule options also accept a leading `@` and registered aliases; unknown tags and
multiple keys for the same canonical tag are errors. Unknown rule names in host options are errors.

```jsonc
{
  "configVersion": 1,
  "rules": { "undocumented-surface": "off" },
  "ruleSeveritiesByTag": {
    "modifier": { "undocumented-surface": "error" },
    "part": { "undocumented-surface": "warn" },
    "csspart": { "undocumented-surface": "warn" },
    "cssstate": { "undocumented-surface": "warn" },
    "pseudo": {
      "surface-not-found": "warn",
      "undocumented-surface": "warn",
    },
  },
}
```

`undocumented-surface` replaces the former modifier, part, and CSS-part documentation rule IDs and
checks AST-derived shadow parts, CSS states, and pseudo-elements for matching descriptions.
`surface-not-found` replaces `name-not-in-css` for documented modifiers and parts, and also checks
that documented pseudo-elements have a matching CSS selector.
`reference-not-found` covers unresolved `@memberOf`, `@member`, and `@affects` references;
`@affects` is a separate block with an explicitly named source modifier. The config migrator preserves
the corresponding rule scopes.
Existing source directives using the former rule IDs remain supported as scoped aliases, so they
don't widen suppression to unrelated surfaces or references.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Basic severity configuration]
{
  "configVersion": 1,
  "rules": {
    "missing-summary": "off", // Allow components without a summary
    "unknown-custom-property": "warn", // Warn about undocumented --acme-* properties
    "duplicate-record-id": "error", // Error on duplicate IDs
  },
  "ruleOptions": { "propertyNamespaces": ["acme"] },
}
```

```jsonc [Strict mode: treat warnings as errors]
{
  "configVersion": 1,
  "rules": {
    "unknown-modifier": "error", // All modifiers must be documented
    "unknown-part": "error", // All parts must be documented
    "structure-unknown-selector": "error", // All structure references must exist
    "undocumented-surface": "error", // All documented surfaces must have descriptions
  },
}
```

:::

</details>

### `overrides`

Each override requires `files`; `rules`, `ruleSeveritiesByTag`, `ruleOptions`, and `naming` are optional. `files` is one glob or an array of globs, all relative to the
config file where the override is declared. Matching overrides apply in order, and later matches win.
The `rules` object accepts the same rule names and severities as the top-level `rules` field.
Its `null` resets apply only to matching files, after earlier settings in layer order.
The `ruleOptions` and `naming` fields accept the same values and resets as their top-level
counterparts. Parser and model settings, such as `membership`, cannot vary by file.
Inherited override blocks append across config layers. Set `overrides` to `null` to clear inherited
blocks; an empty array leaves them intact.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Relax rules for vendor code]
{
  "configVersion": 1,
  "rules": {
    "missing-summary": "error", // Strict by default
  },
  "overrides": [
    {
      "files": "vendor/**/*.css", // But relax for vendor code
      "rules": {
        "missing-summary": "off", // Allow vendor code without summaries
      },
    },
  ],
}
```

```jsonc [Stricter rules for internal components]
{
  "configVersion": 1,
  "rules": {
    "undocumented-surface": "warn", // Default to warning
  },
  "overrides": [
    {
      "files": "src/components/**/*.css", // But require docs for internal code
      "rules": {
        "undocumented-surface": "error", // All documented surfaces must have descriptions
        "missing-summary": "error", // All components must have a summary
      },
    },
  ],
}
```

```jsonc [Multiple file patterns with different rules]
{
  "configVersion": 1,
  "overrides": [
    {
      "files": ["experimental/**/*.css", "deprecated/**/*.css"], // Less strict for experimental
      "rules": {
        "structure-unknown-selector": "warn", // Allow some loose references
      },
    },
    {
      "files": "src/stable/**/*.css", // Strict for stable code
      "rules": {
        "structure-unknown-selector": "error", // All references must resolve
      },
    },
  ],
}
```

```jsonc [File-specific lint policies]
{
  "configVersion": 1,
  "overrides": [
    {
      "files": "src/components/**/*.css",
      "naming": { "component": "pascalCase" },
      "ruleOptions": { "sinceFormat": "semver", "propertyNamespaces": ["acme"] },
    },
  ],
}
```

:::

</details>

### `ruleOptions`

The CLI, language server, Stylelint, and ESLint use these options for authoring checks.

| Property              | Type                           | Purpose                                                                                                       |
| --------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `values.allowInherit` | `boolean \| null`              | Allow `inherit` in sealed/frozen value checks; `null` uses the default (`false`).                             |
| `sealed.mode`         | `"strict" \| "compat" \| null` | `strict` checks the full reset-keyword set; `compat` checks only `unset` and `initial`; `null` uses `strict`. |
| `structureIgnore`     | `string[] \| null`             | Exempt external classes from `structure-unknown-selector`; lists replace inherited values.                    |
| `propertyNamespaces`  | `string[] \| null`             | The project's custom-property namespaces. See the note after this table.                                      |

`propertyNamespaces` names the custom properties your project owns. With `["acme"]`, documented
`@property` subjects must start with `--acme-`, and `unknown-custom-property` reports a
`var(--acme-…)` that isn't documented. Properties outside those namespaces, such as external tokens,
are never reported. Without namespaces, `unknown-custom-property` reports nothing.

Set `ruleOptions` to `null` to clear all inherited options. Set `values` or `sealed` to `null` to
clear that inherited policy family, or an individual option to `null` to use its default.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Default: reject inherit in sealed values]
{
  "configVersion": 1,
  "ruleOptions": {
    "values": {
      "allowInherit": false, // Reject inherit as a reset value
    },
  },
}
```

```jsonc [Allow inherit keyword]
{
  "configVersion": 1,
  "ruleOptions": {
    "values": {
      "allowInherit": true, // Allow inherit as a reset value
    },
  },
}
```

```jsonc [Strict sealed-value checking]
{
  "configVersion": 1,
  "ruleOptions": {
    "sealed": {
      "mode": "strict", // Check full CSS reset keyword set
    },
  },
}
```

```jsonc [Lenient sealed-value checking]
{
  "configVersion": 1,
  "ruleOptions": {
    "sealed": {
      "mode": "compat", // Check only unset and initial
    },
  },
}
```

:::

</details>

## Naming and structure

### `naming`

Set `component` and/or `part` to a naming preset (`pascalCase`, `camelCase`, or `lowercase`) or a custom
regular-expression source. The corresponding name-case rule checks each configured class kind.
Any other string is a custom pattern, so a misspelled preset is treated as a pattern. Invalid
regular expressions produce a configuration error.
Set a field to `null` to clear that inherited convention and use its default. Set `naming` to
`null` to clear all inherited naming conventions.

#### Naming presets

Use built-in conventions to enforce consistent component and part naming across your stylesheets:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [PascalCase components, camelCase parts]
{
  "configVersion": 1,
  "naming": {
    "component": "pascalCase", // e.g., MyButton, AlertDialog
    "part": "camelCase", // e.g., buttonText, dialogTitle
  },
}
```

```jsonc [All lowercase]
{
  "configVersion": 1,
  "naming": {
    "component": "lowercase", // e.g., mybutton, alertdialog
    "part": "lowercase", // e.g., buttontext, dialogtitle
  },
}
```

```jsonc [All camelCase]
{
  "configVersion": 1,
  "naming": {
    "component": "camelCase", // e.g., myButton, alertDialog
    "part": "camelCase", // e.g., buttonText, dialogTitle
  },
}
```

:::

</details>

#### Custom naming patterns

Define regular-expression patterns to enforce domain-specific or legacy naming conventions:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Custom regex for components]
{
  "configVersion": 1,
  "naming": {
    // Custom pattern: start with uppercase, followed by alphanumerics
    "component": "^[A-Z][a-zA-Z0-9]*$",
  },
}
```

```jsonc [Custom regex allowing underscores]
{
  "configVersion": 1,
  "naming": {
    // Custom pattern: lowercase words separated by underscores
    "component": "^[a-z]+(_[a-z]+)*$",
  },
}
```

:::

</details>

### `ruleOptions.structureIgnore`

List external class names that are valid in `@structure` but aren't documented in the current scope.
Entries can be literal names or simple globs, where `*` matches any run of characters.
Use `null` to reset inherited patterns to the default; an empty array selects no patterns.

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Ignore specific external classes]
{
  "configVersion": 1,
  "ruleOptions": {
    "structureIgnore": [
      "external-layout", // Known external component
      "third-party-wrapper", // Known external wrapper
    ],
  },
}
```

```jsonc [Ignore external vendor classes with glob patterns]
{
  "configVersion": 1,
  "ruleOptions": {
    "structureIgnore": [
      "bootstrap-*", // All Bootstrap utility classes
      "tailwind-*", // All Tailwind utility classes
      "material-*", // All Material Design classes
    ],
  },
}
```

```jsonc [Mix literal and glob patterns]
{
  "configVersion": 1,
  "ruleOptions": {
    "structureIgnore": [
      "legacy-component", // Specific legacy class
      "vendor-*", // All vendor-prefixed classes
      "*-utility", // All utility classes, any prefix
    ],
  },
}
```

:::

</details>

## Render options

The `render` object supplies defaults to consumers. Explicit emitter options override them. Set
`render` to `null` to clear all inherited options, or an individual option to `null` to use its
consumer default.

| Property               | Type                                    | Purpose                                                                                                       |
| ---------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `includeInternal`      | `boolean \| null`                       | Include records marked `{@private}`; `null` resets to `false`.                                                |
| `sectionOrder`         | `string[] \| null`                      | Order and include record-page sections; `null` restores the consumer default.                                 |
| `headingPrefix`        | `string \| null`                        | Prefix each record-page title; `null` removes an inherited prefix.                                            |
| `baseHref`             | `string \| null`                        | Base URL for `@related` links and index/sidebar links; `null` removes an inherited base URL.                  |
| `structureView`        | `"text" \| "diagram" \| "both" \| null` | Choose the structure tree, flowchart, or both; `null` restores `both`.                                        |
| `structureVariantView` | `"diagram" \| "sections" \| null`       | Render structure variants as one combined diagram or separate variant subsections; `null` restores `diagram`. |
| `groups`               | `string[] \| null`                      | Put named sidebar/index groups first in the listed order; `null` restores the consumer default.               |
| `exampleFilters`       | `object \| null`                        | Filter examples independently for Markdown, HTML, and hover; `null` clears all inherited filters.             |

### Sections and structure views

Control which sections appear in record documentation and how component structures are rendered:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Reorder sections]
{
  "configVersion": 1,
  "render": {
    "sectionOrder": [
      "examples",
      "remarks:usage",
      "modifiers",
      "states",
      "cssProperties",
      "remarks:a11y",
    ],
  },
}
```

```jsonc [Configure structure view]
{
  "configVersion": 1,
  "render": {
    "structureView": "diagram", // Show component structure as diagram
    "structureVariantView": "sections", // Show variants as separate subsections
  },
}
```

:::

</details>

**Available `sectionOrder` values:** `examples`, `annotations`, `modifiers`, `parts`, `shadowParts`,
`pseudoElements`, `states`, `slots`, `structure`, `subcomponents`, `cssProperties`, `functions`,
`animations`, `layers`, `conditions`, `scopes`, `tokensConsumed`, `related`, `remarks`, and
`remarks:<kind>`. Built-in remark kinds include `usage`, `compat`, `a11y`, `see`, `todo`,
`deprecation`, and `alias`; enabled custom kinds use the same `remarks:<kind>` form. When omitted,
custom remark sections follow built-in remark sections in their first-occurrence order. The config
migrator maps legacy `usage`, `compat`, `accessibility`, and `see` section keys to
`remarks:usage`, `remarks:compat`, `remarks:a11y`, and `remarks:see`.

### Example filtering

Filter examples independently for different output formats (Markdown, HTML, and hover tooltips):

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Filter examples by label for Markdown]
{
  "configVersion": 1,
  "render": {
    "exampleFilters": {
      "markdown": {
        "labels": ["web-component", "react"], // Show these example types
        "includeUnlabeled": false, // Don't show examples without labels
      },
    },
  },
}
```

```jsonc [Different filters per surface]
{
  "configVersion": 1,
  "render": {
    "exampleFilters": {
      "markdown": {
        "labels": ["web-component", "react"], // Show web-component and React examples in Markdown
      },
      "html": {
        "labels": ["web-component"], // Show only web-component examples in HTML output
      },
      "hover": "all", // Explicitly disable label filtering for hover
    },
  },
}
```

:::

</details>

**Example filter structure:** `exampleFilters` may set `markdown`, `html`, and `hover`. Each surface accepts `"all"`, `null`, or an object with a required `labels` array and optional `includeUnlabeled` boolean. `"all"` explicitly disables label filtering. Labels are unique lowercase kebab-case strings. An example is included when any label matches; unlabeled examples are included by default. Set a surface to `null` to clear an inherited filter and fall back to that surface's default. An omitted surface inherits any configured filter.

### General render configuration

Configure display options like internal visibility, base URL, heading prefixes, and sidebar group ordering:

<details>
<summary>Show examples</summary>

::: code-group

```jsonc [Basic render defaults]
{
  "configVersion": 1,
  "render": {
    "includeInternal": false, // Hide internal-only records
    "baseHref": "https://docs.example.com/", // Base URL for links
  },
}
```

```jsonc [Reorder sidebar groups]
{
  "configVersion": 1,
  "render": {
    "groups": [
      "Layouts", // Show first
      "Components", // Show second
      "Utilities", // Show third
      // Other groups follow in default order
    ],
  },
}
```

```jsonc [Complete example combining multiple options]
{
  "configVersion": 1,
  "render": {
    "includeInternal": false, // Hide internal records
    "baseHref": "https://docs.example.com/", // Base URL for links
    "structureView": "diagram", // Show structures as diagrams
    "sectionOrder": ["examples", "modifiers", "states", "cssProperties", "accessibility"],
    "exampleFilters": {
      "markdown": {
        "labels": ["web-component", "react"], // These frameworks only
        "includeUnlabeled": true, // Also include examples without labels
      },
      "hover": null, // No filter for hover tooltips
    },
  },
}
```

:::

</details>

## Complete JSON Schema

The block below is included from the published schema source, so it stays aligned with editor validation:

<<< @/../schemas/cssdoc.schema.json{json}
