# Variable: customProperty

```ts
const customProperty: object;
```

Defined in: [packages/providers/src/aspects.ts:1448](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/aspects.ts#L1448)

Providers for custom property documentation and usage.

## Type Declaration

### assignment()

```ts
assignment(a, index): Diagnostic[];
```

Consumer-side: an assignment `--name: value` must match the property's declared syntax.

#### Parameters

##### a

[`PropertyAssignment`](../../index/interfaces/PropertyAssignment.md)

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

### completions()

```ts
completions(index): Completion[];
```

Suggest declared custom properties from the index.

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Completion`](../interfaces/Completion.md)[]

### definition()

```ts
definition(name, index): Location | undefined;
```

Find a custom property's source location, when indexed.

#### Parameters

##### name

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Location`](../../index/interfaces/Location.md) \| `undefined`

### hover()

```ts
hover(
   name,
   index,
   valueIndex?
): Hover | undefined;
```

Render property documentation and resolved values, when available.

#### Parameters

##### name

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

##### valueIndex?

[`CssDocIndex`](../../index/classes/CssDocIndex.md) = `index`

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`

### model()

```ts
model(index): Diagnostic[];
```

Author-side: a registered property's default (`initial-value`/`@defaultValue`) must match its syntax.

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

### propertyUsage()

```ts
propertyUsage(
   usage,
   index,
   options
): Diagnostic[];
```

Check a property reference's fallback and, when configured, whether its name is known.

#### Parameters

##### usage

[`PropertyUsage`](../../index/interfaces/PropertyUsage.md)

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

##### options

[`UsageOptions`](../interfaces/UsageOptions.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
