# Function: mergeTagSeverities()

```ts
function mergeTagSeverities(
   configuration, 
   base, 
   override?
): RuleSeveritiesByTag;
```

Defined in: [packages/lint-core/src/index.ts:292](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L292)

Merge host tag severities over configuration after resolving tag aliases.

## Parameters

### configuration

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

The effective tag vocabulary.

### base

[`RuleSeveritiesByTag`](../../cssdoc/type-aliases/RuleSeveritiesByTag.md)

Canonical severities from the configuration.

### override?

`Readonly`\<`Record`\<`string`, `Readonly`\<`Record`\<`string`, [`RuleSeverity`](../../core/type-aliases/RuleSeverity.md) \| `undefined`\>\>\>\>

Host-provided severities.

## Returns

[`RuleSeveritiesByTag`](../../cssdoc/type-aliases/RuleSeveritiesByTag.md)

Merged severities keyed by canonical tag name.

## Throws

If a host tag or rule is unknown, or a canonical tag is named twice.
