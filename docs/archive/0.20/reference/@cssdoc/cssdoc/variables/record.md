# Variable: record

```ts
const record: object;
```

Defined in: [packages/providers/src/aspects.ts:292](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/aspects.ts#L292)

Providers for documented records and their usage.

## Type Declaration

### completions()

```ts
completions(index): Completion[];
```

Suggest indexed base classes without their leading dots.

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### Returns

[`Completion`](../interfaces/Completion.md)[]

### definition()

```ts
definition(base, index): Location | undefined;
```

Find the base record's source location, when indexed.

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
   exampleFilter?,
   presentation?
): Hover | undefined;
```

Render the matching record's hover card, or return `undefined` when no record matches.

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

##### presentation?

[`HoverPresentation`](../type-aliases/HoverPresentation.md) = `"vscode"`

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

Check record-level authoring rules, including structure references and naming.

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
