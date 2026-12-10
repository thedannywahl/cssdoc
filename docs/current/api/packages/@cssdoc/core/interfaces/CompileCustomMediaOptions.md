# Interface: CompileCustomMediaOptions

Defined in: [packages/core/src/compile.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/compile.ts#L41)

Options for [compileCustomMediaDeclarations](../functions/compileCustomMediaDeclarations.md).

## Extends

- [`ParseOptions`](ParseOptions.md)
- [`BuildCustomMediaOptions`](BuildCustomMediaOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/core/src/model.ts:663](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L663)

The tag configuration (standard + custom tags, and which are supported). Defaults to a fresh
[CssDocConfiguration](../classes/CssDocConfiguration.md) with every standard tag enabled — i.e. the full built-in vocabulary.
Supply one (e.g. from `@cssdoc/config`) to register custom tags or disable standard ones.

#### Inherited from

[`ParseOptions`](ParseOptions.md).[`configuration`](ParseOptions.md#configuration)

***

### deferInheritance?

```ts
deferInheritance?: boolean;
```

Defined in: [packages/core/src/model.ts:681](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L681)

Leave inherited documentation unresolved for a later project-wide resolution pass.

#### Inherited from

[`ParseOptions`](ParseOptions.md).[`deferInheritance`](ParseOptions.md#deferinheritance)

***

### fileName?

```ts
fileName?: string;
```

Defined in: [packages/core/src/model.ts:679](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L679)

The source filename or portable identity recorded on each entry's [CssSource](CssSource.md). The parser
always records line/column; supply this to also record the file.

#### Inherited from

[`ParseOptions`](ParseOptions.md).[`fileName`](ParseOptions.md#filename)

***

### isRecordBoundary?

```ts
isRecordBoundary?: (commentText) => string | undefined;
```

Defined in: [packages/core/src/model.ts:657](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L657)

How records are delimited. By default a new record begins at any doc comment (`/** … */`) that
carries a configured record tag (`@component`/`@name`, `@utility`, or `@declaration`).
Supply a custom test to split on something else (e.g. a per-component header comment).

#### Parameters

##### commentText

`string`

#### Returns

`string` \| `undefined`

#### Inherited from

[`ParseOptions`](ParseOptions.md).[`isRecordBoundary`](ParseOptions.md#isrecordboundary)

***

### modifierConvention?

```ts
modifierConvention?: ModifierConventionInput;
```

Defined in: [packages/core/src/model.ts:669](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L669)

The modifier convention — how modifier classes are spelled (BEM `.button--primary` by default;
`rscss`, `bare`, or a custom `ModifierConvention` for SUIT/CUBE/etc.). Overrides the
`configuration`'s convention when both are given.

#### Inherited from

[`ParseOptions`](ParseOptions.md).[`modifierConvention`](ParseOptions.md#modifierconvention)

***

### parse?

```ts
parse?: CssParse;
```

Defined in: [packages/core/src/model.ts:674](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L674)

The PostCSS parser to read `css` with. Defaults to `postcss.parse` (plain CSS). Inject a dialect
parser (e.g. `postcss-scss`/`postcss-less` via `@cssdoc/dialects`) to document `.scss`/`.less`.

#### Inherited from

[`ParseOptions`](ParseOptions.md).[`parse`](ParseOptions.md#parse)

***

### resolveValue?

```ts
resolveValue?: (profile, refs) => string | boolean | undefined;
```

Defined in: [packages/core/src/custom-media.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L52)

Resolve each profile's declaration value. Defaults to `true`.

Return a media query list string (for example `(width >= 64rem)`), `true`, or `false`.

#### Parameters

##### profile

`string`

##### refs

readonly [`StructureCustomMediaRef`](StructureCustomMediaRef.md)[]

#### Returns

`string` \| `boolean` \| `undefined`

#### Inherited from

[`BuildCustomMediaOptions`](BuildCustomMediaOptions.md).[`resolveValue`](BuildCustomMediaOptions.md#resolvevalue)

***

### sort?

```ts
sort?: boolean;
```

Defined in: [packages/core/src/custom-media.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L59)

Sort declarations by profile name (default `true`) for stable output.

#### Inherited from

[`BuildCustomMediaOptions`](BuildCustomMediaOptions.md).[`sort`](BuildCustomMediaOptions.md#sort)
