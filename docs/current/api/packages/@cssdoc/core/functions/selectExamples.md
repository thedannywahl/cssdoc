# Function: selectExamples()

```ts
function selectExamples(entry, filter?): readonly string[];
```

Defined in: [packages/core/src/examples.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L26)

Select example bodies without modifying the record or its label metadata.

A labeled example matches when any of its labels is in the filter. Unlabeled examples are kept
unless `includeUnlabeled` is `false`. Private examples are always excluded.

## Parameters

### entry

`Pick`\<[`CssDocEntry`](../interfaces/CssDocEntry.md), `"examples"`\>

A record's examples.

### filter?

[`ExampleFilter`](../interfaces/ExampleFilter.md) \| `null`

Labels to include and whether to retain unlabeled examples.

## Returns

readonly `string`[]

The selected example bodies in their original order.
