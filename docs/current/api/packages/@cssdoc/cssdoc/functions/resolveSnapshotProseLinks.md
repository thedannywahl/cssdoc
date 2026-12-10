# Function: resolveSnapshotProseLinks()

```ts
function resolveSnapshotProseLinks(entries, options?): readonly CssDocEntry[];
```

Defined in: [packages/index/src/projection.ts:95](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/projection.ts#L95)

Attach authoring link resolutions to records that don't already have them.

This retains private content and is not a public projection.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

### options?

`Pick`\<`Partial`\<[`PublicModelOptions`](../interfaces/PublicModelOptions.md)\>, `"lookupFor"` \| `"configuration"`\> = `{}`

## Returns

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]
