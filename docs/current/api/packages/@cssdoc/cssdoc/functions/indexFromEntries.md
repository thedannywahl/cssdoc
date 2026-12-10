# Function: indexFromEntries()

```ts
function indexFromEntries(
   entries, 
   file?, 
   globalPrecedence?, 
   matcher?
): CssDocIndex;
```

Defined in: [packages/index/src/index-model.ts:329](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L329)

Build a query index from existing model entries without recovering original CSS evidence.

This is appropriate for published models and custom integrations that already own parsing.
Entry-only indexes cannot reconstruct every source occurrence, selector, conditional prelude,
or original source span. Supply source-backed occurrence context when a resolver requires it;
absence is unavailable evidence rather than proof of a missing target.

## Parameters

### entries

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Authoring or projected entries to index in the supplied order.

### file?

`string`

Optional source filename for returned locations.

### globalPrecedence?

`"base"` \| `"global"` = `"base"`

Choose local or global modifiers when identities conflict; defaults to base.

### matcher?

[`ModifierMatcher`](../../core/classes/ModifierMatcher.md)

Optional modifier matcher; omission uses the default convention.

## Returns

[`CssDocIndex`](../classes/CssDocIndex.md)

A query index over the supplied entries; this call performs no file/config discovery.
