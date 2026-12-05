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
   presentation?
): Hover | undefined;
```

Defined in: [packages/providers/src/index.ts:212](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/index.ts#L212)

Hover for a class token: the modifier's docs, else the component's card.

Component cards default to VS Code styling for compatibility. Pass `"markdown"` for portable
Markdown without VS Code icons or theme HTML.

## Parameters

### base

`string`

### token

`string`

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

### detail?

[`HoverDetail`](../../cssdoc/type-aliases/HoverDetail.md) = `"full"`

### sections?

[`HoverSections`](../../cssdoc/type-aliases/HoverSections.md)

### sectionOrder?

[`HoverSectionOrder`](../../cssdoc/type-aliases/HoverSectionOrder.md)

### exampleFilter?

[`ExampleFilter`](../../core/interfaces/ExampleFilter.md) \| `null`

### presentation?

[`HoverPresentation`](../../cssdoc/type-aliases/HoverPresentation.md)

## Returns

[`Hover`](../../cssdoc/interfaces/Hover.md) \| `undefined`
