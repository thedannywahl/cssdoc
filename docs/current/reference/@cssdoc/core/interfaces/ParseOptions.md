# Interface: ParseOptions

Defined in: [packages/core/src/model.ts:496](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L496)

Options for [parseCssDocs](../functions/parseCssDocs.md).

## Extended by

- [`CompileCustomMediaOptions`](CompileCustomMediaOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/core/src/model.ts:508](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L508)

The tag configuration (standard + custom tags, and which are supported). Defaults to a fresh
[CssDocConfiguration](../classes/CssDocConfiguration.md) with every standard tag enabled — i.e. the full built-in vocabulary.
Supply one (e.g. from `@cssdoc/config`) to register custom tags or disable standard ones.

***

### fileName?

```ts
fileName?: string;
```

Defined in: [packages/core/src/model.ts:524](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L524)

The source file name to record on each entry's [CssSource](CssSource.md), enabling source links. The parser
always records line/column; supply this to also record the file.

***

### isRecordBoundary?

```ts
isRecordBoundary?: (commentText) => string | undefined;
```

Defined in: [packages/core/src/model.ts:502](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L502)

How records are delimited. By default a new record begins at any doc comment (`/** … */`) that
carries an `@component` or `@name` tag, which is the recommended, framework-agnostic convention.
Supply a custom test to split on something else (e.g. a per-component header comment).

#### Parameters

##### commentText

`string`

#### Returns

`string` \| `undefined`

***

### modifierConvention?

```ts
modifierConvention?: ModifierConventionInput;
```

Defined in: [packages/core/src/model.ts:514](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L514)

The modifier convention — how modifier classes are spelled (BEM `.button--primary` by default;
`rscss`, `bare`, or a custom `ModifierConvention` for SUIT/CUBE/etc.). Overrides the
`configuration`'s convention when both are given.

***

### parse?

```ts
parse?: CssParse;
```

Defined in: [packages/core/src/model.ts:519](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L519)

The PostCSS parser to read `css` with. Defaults to `postcss.parse` (plain CSS). Inject a dialect
parser (e.g. `postcss-scss`/`postcss-less` via `@cssdoc/dialects`) to document `.scss`/`.less`.
