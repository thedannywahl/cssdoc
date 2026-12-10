# Function: completeCustomProperties()

```ts
function completeCustomProperties(index, references?): Completion[];
```

Defined in: [packages/providers/src/completion.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/completion.ts#L36)

Suggest declared custom properties for a CSS value or var() position.

## Parameters

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Index containing property declarations and their documentation.

### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md)

Optional visibility/lookup context and published documentation destinations.

## Returns

[`Completion`](../interfaces/Completion.md)[]

Host-neutral completions; consumed-only token names don't become property declarations.
