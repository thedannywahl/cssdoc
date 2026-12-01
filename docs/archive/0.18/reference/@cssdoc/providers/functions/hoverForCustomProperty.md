# Function: hoverForCustomProperty()

```ts
function hoverForCustomProperty(
   name, 
   index, 
   valueIndex?
): Hover | undefined;
```

Defined in: [packages/providers/src/index.ts:192](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/index.ts#L192)

Hover for a `var(--…)` custom property. `valueIndex` (default `index`) supplies the value graph for
`var()` resolution — pass a project-wide index so a chain that runs through other sheets resolves.

## Parameters

### name

`string`

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

### valueIndex?

[`CssDocIndex`](../../index/classes/CssDocIndex.md) = `index`

## Returns

[`Hover`](../../cssdoc/interfaces/Hover.md) \| `undefined`
