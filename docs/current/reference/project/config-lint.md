# Lint configuration

These settings affect diagnostics, not parsing, model facts, resolution, or public visibility.
See [lint rules](/reference/project/lint) for catalog-owned defaults and examples.

## Rules

`rules` maps supported IDs to off, warn, error, or null. Omission uses the effective inherited value
or catalog default; null resets an explicit severity, and `rules: null` clears all earlier choices.
`undocumented-surface` checks descriptions on CSS-derived surfaces. Usage rules such as
`unknown-modifier` and `unknown-part` check consumer markup; they don't require authoring prose.

## ruleSeveritiesByTag

Map a canonical tag name to a rule severity map. Aliases resolve before merging. Unknown tags,
duplicate canonical keys, unsupported rule/tag combinations, and unknown rules are errors. Each rule
must support the selected block tag. An entry, rule, or whole map can reset with null.
Within one layer, tag-specific settings override the general severity; later layers/overrides apply
in order. Linter host options additionally accept a leading `@` and registered aliases.

## Overrides

Each block requires `files` (one glob or an array). Optional rules, ruleSeveritiesByTag, ruleOptions,
and naming affect matching files. Globs are relative to the declaring config, even when inherited.
Blocks append across layers and run in order; later matches win. Null clears inherited blocks;
an empty list retains them. Project parser/membership/prose settings aren't file-local overrides.

## ruleOptions

| Field                 | Accepted values                        | Default / purpose                                                   |
| --------------------- | -------------------------------------- | ------------------------------------------------------------------- |
| `values.allowInherit` | Boolean/null                           | false; permit inherit in decorator reset checks                     |
| `sealed.mode`         | strict/compat/null                     | strict checks all reset keywords; compat checks unset/initial       |
| `tagOrder`            | Array/null                             | No order; remarks, remarks.kind, example, example.label constraints |
| `propertyNameForm`    | either/prefixed/bare/null              | either; accepted authored property spelling                         |
| `propertyNamespaces`  | Unique lowercase kebab-case array/null | None; project-owned custom-property namespaces                      |
| `structureIgnore`     | String array/null                      | External class names/simple `*` globs exempt from structure checks  |
| `sinceFormat`         | any/semver/pattern object/null         | any; accepted since identifier format                               |

Tag ordering uses dots (`remarks.a11y`), while rendering uses colons (`remarks:a11y`). Entries omitted
from tagOrder impose no constraint. Configuring an order enables tag-order at warn unless an explicit
severity overrides it. Empty arrays choose no entries; null resets to default.

Namespaces such as acme match `--acme-` plus a nonempty suffix after CSS escape decoding, preserving
case. Unknown-custom-property is inactive without namespaces and ignores external namespaces.
SinceFormat `{ "pattern": "..." }` compiles a JavaScript Unicode regex and matches the full identifier;
invalid patterns fail config loading. Semver accepts prerelease/build identifiers. Severity still
controls enforcement.

Null on ruleOptions clears inherited options. Null on values/sealed clears that family; a field reset
restores its default. Lists replace inherited lists; empty family objects preserve inherited fields.

## Naming

`naming.component` and `naming.part` select pascalCase, camelCase, lowercase, or a JavaScript regex
source. Invalid regexes fail loading; a misspelled preset is treated as a custom regex. A null field
clears its inherited convention, and naming null clears both. The corresponding name-case rule
checks the configured classes. No naming convention is imposed when none is selected.
