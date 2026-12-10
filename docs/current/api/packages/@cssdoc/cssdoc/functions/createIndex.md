# Function: createIndex()

```ts
function createIndex(css, options?): CssDocIndex;
```

Defined in: [packages/index/src/index-model.ts:360](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L360)

Build an index from CSS, with source spans. Parses the model via `@cssdoc/core`, then makes a second
PostCSS pass to locate each record and member.

## Parameters

### css

`string`

The CSS source.

### options?

`file` (attached to locations) and `configuration` (custom tags).

#### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

#### deferInheritance?

`boolean`

Leave documentation inheritance unresolved for a project-wide pass.

#### file?

`string`

#### modifierConvention?

[`ModifierConventionInput`](../../core/type-aliases/ModifierConventionInput.md)

#### parse?

(`css`) => `Root_`

The PostCSS parser (inject a dialect parser for `.scss`/`.less`; default `postcss.parse`).

## Returns

[`CssDocIndex`](../classes/CssDocIndex.md)

The index.
