# Variable: record

```ts
const record: object;
```

Defined in: [packages/providers/src/aspects.ts:222](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/aspects.ts#L222)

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
definition(base, index): Location | undefined;
```

#### Parameters

##### base

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Location`](../../index/interfaces/Location.md) \| `undefined`

### hover()

```ts
hover(
   base, 
   index, 
   detail?, 
   sections?, 
   sectionOrder?, 
   exampleFilter?
): Hover | undefined;
```

#### Parameters

##### base

`string`

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

##### detail?

[`HoverDetail`](../type-aliases/HoverDetail.md) = `"full"`

##### sections?

[`HoverSections`](../type-aliases/HoverSections.md)

##### sectionOrder?

[`HoverSectionOrder`](../type-aliases/HoverSectionOrder.md)

##### exampleFilter?

[`ExampleFilter`](../../core/interfaces/ExampleFilter.md) \| `null`

#### Returns

[`Hover`](../interfaces/Hover.md) \| `undefined`

### model()

```ts
model(
   index, 
   naming?, 
   structureIgnore?, 
   siblingIndex?, 
   ruleOptions?
): Diagnostic[];
```

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

##### naming?

[`ResolvedNaming`](../interfaces/ResolvedNaming.md)

##### structureIgnore?

readonly `string`[] = `[]`

##### siblingIndex?

[`CssDocIndex`](../../index/classes/CssDocIndex.md) = `index`

##### ruleOptions?

[`RuleOptions`](../interfaces/RuleOptions.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
