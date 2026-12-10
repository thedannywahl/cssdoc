# Interface: ParseOptions

Defined in: [packages/core/src/model.ts:651](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L651)

Options for [parseCssDocs](../functions/parseCssDocs.md).

## Extended by

- [`CompileCustomMediaOptions`](CompileCustomMediaOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/core/src/model.ts:663](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L663)

The tag configuration (standard + custom tags, and which are supported). Defaults to a fresh
[CssDocConfiguration](../classes/CssDocConfiguration.md) with every standard tag enabled — i.e. the full built-in vocabulary.
Supply one (e.g. from `@cssdoc/config`) to register custom tags or disable standard ones.

***

### deferInheritance?

```ts
deferInheritance?: boolean;
```

Defined in: [packages/core/src/model.ts:681](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L681)

Leave inherited documentation unresolved for a later project-wide resolution pass.

***

### fileName?

```ts
fileName?: string;
```

Defined in: [packages/core/src/model.ts:679](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L679)

The source filename or portable identity recorded on each entry's [CssSource](CssSource.md). The parser
always records line/column; supply this to also record the file.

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

***

### modifierConvention?

```ts
modifierConvention?: ModifierConventionInput;
```

Defined in: [packages/core/src/model.ts:669](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L669)

The modifier convention — how modifier classes are spelled (BEM `.button--primary` by default;
`rscss`, `bare`, or a custom `ModifierConvention` for SUIT/CUBE/etc.). Overrides the
`configuration`'s convention when both are given.

***

### parse?

```ts
parse?: CssParse;
```

Defined in: [packages/core/src/model.ts:674](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L674)

The PostCSS parser to read `css` with. Defaults to `postcss.parse` (plain CSS). Inject a dialect
parser (e.g. `postcss-scss`/`postcss-less` via `@cssdoc/dialects`) to document `.scss`/`.less`.
