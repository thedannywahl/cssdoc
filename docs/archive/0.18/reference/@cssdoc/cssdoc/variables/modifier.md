# Variable: modifier

```ts
const modifier: object;
```

Defined in: [packages/providers/src/aspects.ts:928](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/aspects.ts#L928)

## Type Declaration

### classUsage()

```ts
classUsage(usage, index): Diagnostic[];
```

#### Parameters

##### usage

[`ClassUsage`](../../index/interfaces/ClassUsage.md)

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

### completions()

```ts
completions(base, index): Completion[];
```

#### Parameters

##### base

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Completion`](../interfaces/Completion.md)[]

### definition()

```ts
definition(
   base, 
   token, 
   index
): Location | undefined;
```

#### Parameters

##### base

`string`

##### token

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Location`](../../index/interfaces/Location.md) \| `undefined`

### hover()

```ts
hover(
   base, 
   token, 
   index
): Hover | undefined;
```

#### Parameters

##### base

`string`

##### token

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`

### model()

```ts
model(index): Diagnostic[];
```

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
