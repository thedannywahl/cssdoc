# Parsing configuration

These project-wide settings control interpretation and resolution. They cannot vary through lint
file overrides. Omitted values inherit; accepted `null` values clear inherited explicit settings.

## Tags

`noStandardTags` defaults to false. True starts with custom definitions only. `supportForTags` can
then enable selected standard tags. See [the tag catalog](/reference/authoring/doc-comment-tags).

### tagDefinitions

Each custom definition requires `tagName` and `syntaxKind` (`record`, `block`, `modifier`, `inline`).
Names may start with `@`, then a letter and letters/digits/hyphens. Optional `allowMultiple` controls
repetition; record tags may set `recordKind` (component/utility/declaration). `aliasFor` identifies
a registered canonical tag. Inline `metadata` declares nonempty unique `parents` and `argument`
(`none`, `optional`, `required`); parent/header restrictions are validated. Custom prose use and
header metadata are separate. Adding a tag doesn't add consumer-specific rendering logic.

#### Typed custom blocks

In 1.1, a block definition can opt into a portable value contract:

```json
{
  "configVersion": 1,
  "tagDefinitions": [
    {
      "tagName": "priority",
      "syntaxKind": "block",
      "allowMultiple": true,
      "customBlock": {
        "identity": "example/priority",
        "revision": 1,
        "placement": "either",
        "value": { "kind": "enum", "values": ["low", "normal", "high"] },
        "inlineTags": ["private"]
      }
    }
  ]
}
```

```css
/**
 * @component button - Starts an action.
 * @priority - high
 * @priority low {@private} - Internal priority.
 * @priority high - Primary action.
 */
.button {
}
```

`identity` uses lowercase `namespace/name`; `revision` is a positive safe integer. Reuse an
identity and revision only for identical contracts. `placement` is `header`, `body`, or `either`.
A header value precedes the divider and can have separate prose after it; a body value follows
the divider. Values occupy the first authored line. Continuation lines are prose.

Value kinds are `string`, `boolean`, `number`, `integer`, `enum`, and `list`. An enum's `values`
are unique strings; a list's `items` is one scalar descriptor, not another list. Numbers must be
finite and integers exactly representable. Values aren't coerced. Quote strings when needed to
preserve a divider; an optional absent value differs from `""`. Set `optional` to allow absence.

`inlineTags` lists permitted header metadata. `private` hides that occurrence from public output;
malformed metadata fails closed. Metadata definitions and aliases must resolve in the configuration.
Existing definitions without `customBlock` remain untyped. Unknown tags stay unknown: changing
their diagnostic severity doesn't register them or infer a type. Typed value failures use
`invalid-custom-block-value`; configure its severity like other lint rules.

The model carries `customBlockData` with source-ordered valid, invalid, and untyped occurrences
and their referenced declarations. `customBlocks` remains the compatibility view. The base Draft-07
schema checks the model shape; resolved contract validation also checks values against declarations.
The JSON emitter validates and projects typed blocks before publishing. Core's `toJson` rejects
typed-block snapshots; use `@cssdoc/json` instead. For programmatic parsing and direct renderers,
pass the active configuration so custom tags and inline aliases are interpreted consistently.

Upgrade model consumers before producers: 1.1 readers accept supported 1.0 snapshots as untyped
data, but 1.0 readers aren't guaranteed to accept 1.1 snapshots.

### supportForTags

Map names to true/false to enable/disable them. Null entries reset one tag; null for the whole map
clears inherited support overrides; an empty map preserves them. Aliases resolve canonically.
Disabled and unknown authored tags remain available to diagnostics.

## Stages

`stages.add` and `stages.remove` are unique-name arrays. Defaults are alpha, beta, experimental,
and stable. Names are case-sensitive lowercase kebab-case starting with a letter. A layer cannot
add and remove the same stage; later layers may restore previously removed stages.

## modifierConvention

Default `bem` uses suffix modifiers and `__` elements; `rscss` uses chained `-` classes; `bare`
recognizes chained classes without a prefix. Null restores BEM. A custom object requires:

| Field                | Meaning                                                             |
| -------------------- | ------------------------------------------------------------------- |
| `structure`          | suffix, chained, or attribute                                       |
| `separator`          | Literal prefix/delimiter string or array                            |
| `elementSeparator`   | Optional part delimiter string/array                                |
| `statePrefixes`      | Optional state class prefix array                                   |
| `statePseudoClasses` | Optional replacement native-state allow-list, without colons        |
| `pseudoElements`     | Optional replacement native pseudo-element allow-list, without `::` |
| `propValue`          | Split class modifier names into property/value                      |
| `propValueSeparator` | Delimiter for that split                                            |

Attribute conventions derive property/value pairs automatically. These settings recognize CSS facts;
they don't rewrite CSS. See [the convention recipes](/guide/setup/config).

## inlineComments

Ordinary comments on member rules combine with tag prose using append (tag first, default), prepend,
replace, or ignore. Null restores append. Comments on base/nonmember rules aren't member descriptions.
A `/* @todo ... */` is a to-do, not general member prose.

## Prose

`prose.mode` selects markdown (full-core default), plain, or auto. `prose.tags` overrides by tag;
`prose.remarkKinds` overrides by remark kind with highest precedence. Maps and entries accept null
resets. Lite always uses plain mode. See [prose interpretation](/reference/authoring/prose-and-examples).

## Remarks

`remarks.kinds` maps built-in/custom kind names to `enabled` and `visibility` (public/private).
Each field, a kind, or the kinds map may reset with null. Names are lowercase kebab-case starting
with a letter. Built-in kinds are usage, compat, a11y, see, todo, deprecation, and alias. Todo is
private by default; other built-ins are public. An explicit private marker still controls visibility.

## Documentation inheritance

`inheritance.fields` selects fill/append/prepend/local-if-present/local-only per field;
`inheritance.remarkKinds` accepts the repeatable policies, excluding fill. Maps/entries accept null.
Single-value prose defaults to fill and repeatable prose to append. Kind policies apply independently
of the general prose field. See [inheritance](/reference/authoring/relationships).

## Membership

`membership.conflicts` accepts unresolved (default), prefer-child, or prefer-unique-parent.
`membership.reciprocity` accepts infer (default) or require. Null at the object/field restores the
default. See [membership outcomes](/reference/authoring/relationships#resolution-policies).

## globalPrecedence

When a record/global modifier competes with a local definition, base (default) prefers the explicit
local definition and global prefers the global one. Null clears an inherited choice. Mark global
modifiers with `{@global}` in the header; don't use an old `@global name prose` modifier declaration.
Record-level `@global` flags a global record and is a different grammar position.
