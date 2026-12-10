# Function: hoverForClass()

```ts
function hoverForClass(
   base, 
   token, 
   index, 
   detail?, 
   sections?, 
   sectionOrder?, 
   exampleFilter?, 
   presentation?, 
   references?
): Hover | undefined;
```

Defined in: [packages/providers/src/hover.ts:24](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/hover.ts#L24)

Hover for a class token: the modifier's docs, else the component's card.

Component cards default to VS Code styling for compatibility. Pass `"markdown"` for portable
Markdown without VS Code icons or theme HTML. The optional reference context controls record
page destinations; by default they use `/` and `.md`.

## Parameters

### base

`string`

### token

`string`

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

### detail?

[`HoverDetail`](../type-aliases/HoverDetail.md) = `"full"`

### sections?

[`HoverSections`](../type-aliases/HoverSections.md)

### sectionOrder?

[`HoverSectionOrder`](../type-aliases/HoverSectionOrder.md)

### exampleFilter?

[`ExampleFilter`](../../core/interfaces/ExampleFilter.md) \| `null`

### presentation?

[`HoverPresentation`](../type-aliases/HoverPresentation.md)

### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md)

## Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`
