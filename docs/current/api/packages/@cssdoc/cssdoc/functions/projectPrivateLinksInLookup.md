# Function: projectPrivateLinksInLookup()

```ts
function projectPrivateLinksInLookup(
   text, 
   mode, 
   lookup, 
   configuration?
): PublicProseProjection;
```

Defined in: [packages/index/src/prose-projection.ts:380](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L380)

Project private-target links in prose using the source's reference lookup.

Callers must handle the returned unavailable flag before publishing the result. Inherited prose
must use its original source's lookup, not the inheriting record's lookup.

## Parameters

### text

`string`

Authored prose.

### mode

`"plain"` \| `"markdown"`

Effective prose mode.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

The original prose's source and provider lookup context.

### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

Active inline-tag vocabulary.

## Returns

[`PublicProseProjection`](../../core/prose/interfaces/PublicProseProjection.md)

Public prose fragments and lookup availability.
