# Function: hoverForFunction()

```ts
function hoverForFunction(
   name, 
   index, 
   references?
): Hover | undefined;
```

Defined in: [packages/providers/src/hover.ts:77](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/hover.ts#L77)

Build hover documentation for a known custom CSS function.

## Parameters

### name

`string`

Canonical function name, including -- where present in CSS.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Index supplying its signature and description.

### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md)

Optional original lookup/visibility and documentation destination context.

## Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`

Host-neutral hover Markdown, or undefined when no function documentation is available.
