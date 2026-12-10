# Render configuration

The project `render` object supplies presentation defaults to integrations. Explicit API options can
override them; a raw emitter call doesn't automatically discover a config. Pass the resolved project
and appropriate effective render options, or use the TypeDoc integration. Null clears inherited
settings so the consumer's default applies. API-only hooks are not JSON config fields.

## Fields

| Field                  | Values / default                                | Effect                                        |
| ---------------------- | ----------------------------------------------- | --------------------------------------------- |
| `destinations`         | Reference → extensionless slug map; null resets | Portable record-page paths                    |
| `includeInternal`      | Boolean/null; false                             | Include records marked private                |
| `sectionOrder`         | Section key array/null                          | Order/inclusion; omitted sections are dropped |
| `headingPrefix`        | String/null; none                               | Prefix record-page headings                   |
| `baseHref`             | String/null                                     | Prefix documentation links                    |
| `structureView`        | text/diagram/both/null; both                    | Structure representation                      |
| `structureVariantView` | diagram/sections/null; diagram                  | Combined variants or separate subsections     |
| `groups`               | String array/null                               | Listed sidebar/index group labels first       |
| `exampleFilters`       | Surface filter map/null                         | Markdown, HTML, and hover examples            |

Destinations can reset one mapping with null. Each slash-separated slug segment uses lowercase
letters/digits with optional internal hyphens, excludes reserved Windows names, and has no extension.
References must be unambiguous. Derived paths, explicit paths, case-normalized collisions, and
collisions with generated support files are validated before output writes.

## Sections and structure views

Section keys are examples, annotations, modifiers, parts, shadowParts, pseudoElements, states, slots,
structure, subcomponents, cssProperties, functions, animations, layers, conditions, scopes,
tokensConsumed, related, remarks, and `remarks:<kind>`. Built-in kinds include usage, compat, a11y,
see, todo, deprecation, and alias; enabled custom kinds use the same notation. Default custom remark
sections follow built-in remarks in first-occurrence order. Markdown and HTML share section keys.

A nonempty explicit order selects the sections shown. Use current `remarks:a11y` rather than legacy
accessibility. The TypeDoc integration forwards Markdown render options, including annotation
inclusion and custom marker classes. Public annotations render by default; `includeAnnotations`
and `includeDecorators` are API options, not accepted render config properties.

## Example filtering

Each markdown/html/hover surface accepts `"all"`, null, or an object with required labels and optional
includeUnlabeled (true by default). Labels match any selected example label; unlabeled examples
remain included unless disabled. An object replaces the inherited surface filter completely.
Omission inherits; null restores the surface default; all explicitly disables label filtering.
Visibility projection applies independently, before filtering. A null exampleFilters map clears all
inherited surface settings. See [prose and examples](/reference/authoring/prose-and-examples).

## API hooks

Markdown supports resolveToken, resolveSource, importSnippet, resolveComponent, members, classNames,
and lookupFor where appropriate. A classNames marker wraps only the marker word, leaving reason
prose outside the span. Import snippets complement remarks:usage; they aren't an automatic demo
renderer. See [outputs](/reference/project/outputs) and
[Markdown API](/api/packages/@cssdoc/markdown/).
