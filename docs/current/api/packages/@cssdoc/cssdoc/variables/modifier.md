# Variable: modifier

```ts
const modifier: object;
```

Defined in: [packages/providers/src/aspects/modifier.ts:381](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects/modifier.ts#L381)

Provides model, usage, completion, hover, and definition aspects for modifiers.

## Type Declaration

### classUsage()

```ts
classUsage(usage, index): Diagnostic[];
```

Diagnose unknown or deprecated modifier usage on a recognized base class.

#### Parameters

##### usage

[`ClassUsage`](../interfaces/ClassUsage.md)

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

### completions()

```ts
completions(
   base, 
   index, 
   references?
): Completion[];
```

Suggest direct and global modifiers for a recognized base class.

#### Parameters

##### base

`string`

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

##### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md) = `DEFAULT_HOVER_REFERENCES`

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

[`CssDocIndex`](../classes/CssDocIndex.md)

#### Returns

[`Location`](../interfaces/Location.md) \| `undefined`

### hover()

```ts
hover(
   base, 
   token, 
   index, 
   references?
): Hover | undefined;
```

Render hover content for a directly documented modifier, when found.

#### Parameters

##### base

`string`

##### token

`string`

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

##### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md) = `DEFAULT_HOVER_REFERENCES`

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`

### model()

```ts
model(index): Diagnostic[];
```

Check modifier documentation and selector drift across indexed records.

#### Parameters

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
