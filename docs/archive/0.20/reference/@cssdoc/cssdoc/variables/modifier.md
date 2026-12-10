# Variable: modifier

```ts
const modifier: object;
```

Defined in: [packages/providers/src/aspects.ts:1036](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/aspects.ts#L1036)

Providers for modifier documentation and usage.

## Type Declaration

### classUsage()

```ts
classUsage(usage, index): Diagnostic[];
```

Diagnose unknown or deprecated modifier usage on a recognized base class.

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

Suggest direct and global modifiers for a recognized base class.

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

Find a modifier's source location, when indexed.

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

Render hover content for a directly documented modifier, when found.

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

Check modifier documentation and selector drift across indexed records.

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
