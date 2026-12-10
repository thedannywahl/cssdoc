# Function: projectPublicSnapshot()

```ts
function projectPublicSnapshot(entries, options?): readonly CssDocEntry[];
```

Defined in: [packages/index/src/projection.ts:22](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/projection.ts#L22)

Project a closed model snapshot for a renderer, retaining private content only when requested.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Original records, including private reference targets.

### options?

`Partial`\<[`PublicModelOptions`](../interfaces/PublicModelOptions.md)\> & `object` = `{}`

Rendering and privacy options; absent lookups use the complete snapshot,
grouped by portable source keys when available.

## Returns

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Projected records, retaining private content when requested.

## Throws

If a field has conflicting possible prose interpretations.
