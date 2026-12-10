# Function: completeFunctions()

```ts
function completeFunctions(index, references?): Completion[];
```

Defined in: [packages/providers/src/completion.ts:50](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/completion.ts#L50)

Suggest documented custom CSS functions at a value position.

## Parameters

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Index containing custom function definitions.

### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md)

Optional original lookup/visibility and documentation URL context.

## Returns

[`Completion`](../interfaces/Completion.md)[]

Host-neutral completions for known function signatures; no source edits are applied.
