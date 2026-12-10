# Variable: func

```ts
const func: object;
```

Defined in: [packages/providers/src/aspects/function.ts:16](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects/function.ts#L16)

Providers for documented CSS functions.

## Type Declaration

### completions()

```ts
completions(index, references?): Completion[];
```

Suggest documented custom functions from the index.

#### Parameters

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

##### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md) = `DEFAULT_HOVER_REFERENCES`

#### Returns

[`Completion`](../interfaces/Completion.md)[]

### definition()

```ts
definition(name, index): Location | undefined;
```

Find the first matching custom function's source location, when indexed.

#### Parameters

##### name

`string`

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

#### Returns

[`Location`](../interfaces/Location.md) \| `undefined`

### hover()

```ts
hover(
   name, 
   index, 
   references?
): Hover | undefined;
```

Render the first matching function's signature and description.

#### Parameters

##### name

`string`

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

##### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md) = `DEFAULT_HOVER_REFERENCES`

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`
