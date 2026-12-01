# Variable: func

```ts
const func: object;
```

Defined in: [packages/providers/src/aspects.ts:1438](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/aspects.ts#L1438)

## Type Declaration

### completions()

```ts
completions(index): Completion[];
```

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Completion`](../interfaces/Completion.md)[]

### definition()

```ts
definition(name, index): Location | undefined;
```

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

#### Parameters

##### name

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`
