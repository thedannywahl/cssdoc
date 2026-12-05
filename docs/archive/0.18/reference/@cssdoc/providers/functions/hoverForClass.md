# Function: hoverForClass()

```ts
function hoverForClass(
   base, 
   token, 
   index, 
   detail?, 
   sections?, 
   sectionOrder?, 
   exampleFilter?
): Hover | undefined;
```

Defined in: [packages/providers/src/index.ts:173](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/index.ts#L173)

Hover for a class token: the modifier's docs, else the component's card (at the given detail).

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

## Returns

[`Hover`](../../cssdoc/interfaces/Hover.md) \| `undefined`
