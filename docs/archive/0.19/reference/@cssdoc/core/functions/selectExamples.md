# Function: selectExamples()

```ts
function selectExamples(entry, filter?): readonly string[];
```

Defined in: [packages/core/src/examples.ts:11](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/examples.ts#L11)

Select example bodies without modifying the record or its label metadata.

## Parameters

### entry

`Pick`\<[`CssDocEntry`](../interfaces/CssDocEntry.md), `"examples"` \| `"exampleLabels"`\>

### filter?

[`ExampleFilter`](../interfaces/ExampleFilter.md) \| `null`

## Returns

readonly `string`[]
