# Function: selectExamples()

```ts
function selectExamples(entry, filter?): readonly string[];
```

Defined in: [packages/core/src/examples.ts:21](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/examples.ts#L21)

Select example bodies without modifying the record or its label metadata.

A labeled example matches when any of its labels is in the filter. Unlabeled examples are kept
unless `includeUnlabeled` is `false`. Without a filter, the original examples array is returned.

## Parameters

### entry

`Pick`\<[`CssDocEntry`](../interfaces/CssDocEntry.md), `"examples"` \| `"exampleLabels"`\>

A record's examples and optional labels keyed by example index.

### filter?

[`ExampleFilter`](../interfaces/ExampleFilter.md) \| `null`

Labels to include and whether to retain unlabeled examples.

## Returns

readonly `string`[]

The selected example bodies in their original order.
