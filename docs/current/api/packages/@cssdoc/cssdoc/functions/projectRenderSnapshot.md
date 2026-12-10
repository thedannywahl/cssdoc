# Function: projectRenderSnapshot()

```ts
function projectRenderSnapshot(entries, options?): readonly CssDocEntry[];
```

Defined in: [packages/index/src/projection.ts:115](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/projection.ts#L115)

Prepare a model snapshot for rendering in the requested public or author view.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Original records, including private reference targets.

### options?

`Partial`\<[`PublicModelOptions`](../interfaces/PublicModelOptions.md)\> & `object` = `{}`

Rendering and privacy options.

## Returns

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Projected public records or author records with prose links resolved.
