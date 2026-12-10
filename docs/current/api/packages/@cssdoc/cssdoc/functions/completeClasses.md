# Function: completeClasses()

```ts
function completeClasses(
   base, 
   index, 
   references?
): Completion[];
```

Defined in: [packages/providers/src/completion.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/completion.ts#L19)

Suggest documented component classes or modifiers at a consumer class position.

## Parameters

### base

`string` \| `undefined`

Known component base class; undefined requests component classes instead of modifiers.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Semantic index supplying documented CSS facts and the active modifier convention.

### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md)

Optional original lookup/visibility and documentation-destination context.

## Returns

[`Completion`](../interfaces/Completion.md)[]

Host-neutral completion items. The host applies edits and translates kinds/presentation;
this function doesn't inspect a document cursor or mutate the index.
