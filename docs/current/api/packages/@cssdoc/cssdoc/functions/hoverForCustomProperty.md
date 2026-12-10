# Function: hoverForCustomProperty()

```ts
function hoverForCustomProperty(
   name, 
   index, 
   valueIndex?, 
   references?
): Hover | undefined;
```

Defined in: [packages/providers/src/hover.ts:60](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/hover.ts#L60)

Hover for a `var(--…)` custom property. `valueIndex` (default `index`) supplies the value graph for
`var()` resolution — pass a project-wide index so a chain that runs through other sheets resolves.

## Parameters

### name

`string`

The custom-property name, including its `--` prefix.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

The index containing the property documentation.

### valueIndex?

[`CssDocIndex`](../classes/CssDocIndex.md) = `index`

The index containing values to resolve; defaults to `index`.

### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md)

Project visibility and destinations for prose links.

## Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`

Hover content, or `undefined` if the property is neither documented nor in the value graph.
