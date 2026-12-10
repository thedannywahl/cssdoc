# Variable: customProperty

```ts
const customProperty: object;
```

Defined in: [packages/providers/src/aspects/custom-property.ts:121](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects/custom-property.ts#L121)

Providers for custom property documentation and usage.

## Type Declaration

### assignment()

```ts
assignment(a, index): Diagnostic[];
```

Consumer-side: an assignment `--name: value` must match the property's declared syntax.

#### Parameters

##### a

[`PropertyAssignment`](../interfaces/PropertyAssignment.md)

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

### completions()

```ts
completions(index, references?): Completion[];
```

Suggest declared custom properties from the index.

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

Find a custom property's source location, when indexed.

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
   valueIndex?, 
   references?
): Hover | undefined;
```

Render property documentation and resolved values, when available.

#### Parameters

##### name

`string`

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

##### valueIndex?

[`CssDocIndex`](../classes/CssDocIndex.md) = `index`

##### references?

[`HoverReferenceContext`](../interfaces/HoverReferenceContext.md) = `DEFAULT_HOVER_REFERENCES`

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`

### model()

```ts
model(index): Diagnostic[];
```

Author-side: registered initial values must match their syntax.

#### Parameters

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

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

[`PropertyUsage`](../interfaces/PropertyUsage.md)

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

##### options

[`UsageOptions`](../interfaces/UsageOptions.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
