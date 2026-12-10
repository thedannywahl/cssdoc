# Properties and tokens

A declared custom property is a configurable API, described with `@property`. A consumed token is a
custom property read by `var()`, described with `@token`. A description doesn't create a missing CSS
consumption or override a CSS registration.

## Property subjects and descriptors

Property subjects accept a canonical CSS custom-property name, with or without the leading `--`
according to `ruleOptions.propertyNameForm` (`either`, `prefixed`, or `bare`). CSS escapes normalize
before matching. `propertyNamespaces` such as `["acme"]` apply to `--acme-` plus a nonempty suffix,
case-sensitively; properties outside those namespaces aren't unknown project properties.

Use `{@syntax "<length>"}`, `{@inherits false}`, and `{@initial 0px}` before the prose divider.
A bare `{@inherits}` means true. An actual CSS `@property` registration anywhere in the stylesheet
wins over conflicting authored descriptors. `property-descriptor-conflict` reports disagreement;
syntax compares parsed grammar, inheritance compares booleans, and initial values compare CSS tokens.
Values such as `0` and `0px` retain their distinction.

`{@initial}` describes registration semantics, not every runtime fallback or an arbitrary default.
Migration preserves ambiguous legacy defaults for review. Registered-value checks cover initial
values, assignments, and `var()` fallbacks. Universal syntax and runtime substitutions such as
`var()`/`env()` cannot be validated as known static values and are skipped where appropriate.

## Consumed tokens

`@token --x, --y - ...` attaches one description to multiple consumed properties. Every subject must
have matching `var()` consumption in the record. An unmatched subject is retained for diagnostics
but doesn't invent a consumed property. Repeat the tag when guidance differs. Unqualified
`@token - ...` adds general token guidance.

Identical descriptions coalesce in the rendered view while keeping occurrence spans. Different
nonempty descriptions report `conflicting-token-description` and use the first in source order.
The Markdown `resolveToken` hook can supply consumed-token syntax and values; it doesn't change
what CSS facts the parser discovered.

See [Document a component](/guide/write/authoring), [lint rules](/reference/project/lint),
[outputs](/reference/project/outputs), and [generator mappings](/reference/project/integrations).
