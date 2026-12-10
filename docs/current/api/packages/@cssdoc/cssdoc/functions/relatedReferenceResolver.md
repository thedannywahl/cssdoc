# Function: relatedReferenceResolver()

```ts
function relatedReferenceResolver(entries, lookupFor?): (entry, related, index) => 
  | CssDocProseLink
  | undefined;
```

Defined in: [packages/index/src/related-reference.ts:24](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/related-reference.ts#L24)

Creates a source-aware resolver for related record links.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

### lookupFor?

(`context`) => [`ReferenceLookup`](../interfaces/ReferenceLookup.md)

## Returns

(`entry`, `related`, `index`) => 
  \| [`CssDocProseLink`](../../core/interfaces/CssDocProseLink.md)
  \| `undefined`
