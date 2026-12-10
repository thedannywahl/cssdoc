# Function: selectExampleIndices()

```ts
function selectExampleIndices(
   entry, 
   filter?, 
   includePrivate?
): number[];
```

Defined in: [packages/core/src/examples.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L41)

Select original example indices, retaining their relationship to source metadata.

## Parameters

### entry

`Pick`\<[`CssDocEntry`](../interfaces/CssDocEntry.md), `"examples"`\>

A record's examples.

### filter?

[`ExampleFilter`](../interfaces/ExampleFilter.md) \| `null`

Labels to include and whether to retain unlabeled examples.

### includePrivate?

`boolean` = `false`

Include private examples for explicitly requested internal output.

## Returns

`number`[]

Selected indices in source order.
