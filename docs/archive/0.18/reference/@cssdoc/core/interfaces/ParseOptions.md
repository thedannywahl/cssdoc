# Interface: ParseOptions

Defined in: [packages/core/src/model.ts:475](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/model.ts#L475)

Options for [parseCssDocs](../functions/parseCssDocs.md).

## Extended by

- [`CompileCustomMediaOptions`](CompileCustomMediaOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/core/src/model.ts:487](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/model.ts#L487)

The tag configuration (standard + custom tags, and which are supported). Defaults to a fresh
[CssDocConfiguration](../classes/CssDocConfiguration.md) with every standard tag enabled — i.e. the full built-in vocabulary.
Supply one (e.g. from `@cssdoc/config`) to register custom tags or disable standard ones.

***

### fileName?

```ts
fileName?: string;
```

Defined in: [packages/core/src/model.ts:503](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/model.ts#L503)

The source file name to record on each entry's [CssSource](CssSource.md), enabling source links. The parser
always records line/column; supply this to also record the file.

***

### isRecordBoundary?

```ts
isRecordBoundary?: (commentText) => string | undefined;
```

Defined in: [packages/core/src/model.ts:481](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/model.ts#L481)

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

Defined in: [packages/core/src/model.ts:493](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/model.ts#L493)

The modifier convention — how modifier classes are spelled (BEM `.button--primary` by default;
`rscss`, `bare`, or a custom `ModifierConvention` for SUIT/CUBE/etc.). Overrides the
`configuration`'s convention when both are given.

***

### parse?

```ts
parse?: CssParse;
```

Defined in: [packages/core/src/model.ts:498](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/model.ts#L498)

The PostCSS parser to read `css` with. Defaults to `postcss.parse` (plain CSS). Inject a dialect
parser (e.g. `postcss-scss`/`postcss-less` via `@cssdoc/dialects`) to document `.scss`/`.less`.
