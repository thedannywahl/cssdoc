# Variable: func

```ts
const func: object;
```

Defined in: [packages/providers/src/aspects.ts:1563](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/aspects.ts#L1563)

Providers for documented CSS functions.

## Type Declaration

### completions()

```ts
completions(index): Completion[];
```

Suggest documented custom functions from the index.

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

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

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Location`](../../index/interfaces/Location.md) \| `undefined`

### hover()

```ts
hover(name, index): Hover | undefined;
```

Render the first matching function's signature and description.

#### Parameters

##### name

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`
