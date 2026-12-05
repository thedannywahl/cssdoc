# Function: hoverForCustomProperty()

```ts
function hoverForCustomProperty(
   name,
   index,
   valueIndex?
): Hover | undefined;
```

Defined in: [packages/providers/src/index.ts:237](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/index.ts#L237)

Hover for a `var(--…)` custom property. `valueIndex` (default `index`) supplies the value graph for
`var()` resolution — pass a project-wide index so a chain that runs through other sheets resolves.

## Parameters

### name

`string`

The custom-property name, including its `--` prefix.

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

The index containing the property documentation.

### valueIndex?

[`CssDocIndex`](../../index/classes/CssDocIndex.md) = `index`

The index containing values to resolve; defaults to `index`.

## Returns

[`Hover`](../../cssdoc/interfaces/Hover.md) \| `undefined`

Hover content, or `undefined` if the property is neither documented nor in the value graph.
