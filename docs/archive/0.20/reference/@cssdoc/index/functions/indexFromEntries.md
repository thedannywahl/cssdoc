# Function: indexFromEntries()

```ts
function indexFromEntries(
   entries,
   file?,
   globalPrecedence?,
   matcher?
): CssDocIndex;
```

Defined in: [packages/index/src/index.ts:554](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L554)

Build an index from a model snapshot (no source spans). `matcher` defaults to BEM when omitted —
pass the governing scope's own `index.matcher` when merging in provider/sibling entries, so a
non-BEM project's modifier convention (rscss, attribute, …) still applies to the merged index.

## Parameters

### entries

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Records to index in the given order.

### file?

`string`

Optional filename stored in the index and its manifest.

### globalPrecedence?

`"base"` \| `"global"` = `"base"`

Whether a base or global modifier wins on conflict; defaults to `base`.

### matcher?

[`ModifierMatcher`](../../core/classes/ModifierMatcher.md)

Modifier matcher for the governing scope; defaults to BEM.

## Returns

[`CssDocIndex`](../classes/CssDocIndex.md)

An index without source spans or collected custom-property values.
