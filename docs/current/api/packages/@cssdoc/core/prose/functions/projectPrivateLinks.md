# Function: projectPrivateLinks()

```ts
function projectPrivateLinks(
   text, 
   mode, 
   resolveVisibility, 
   configuration?
): PublicProseProjection;
```

Defined in: [packages/core/src/prose/links.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/links.ts#L91)

Replace confirmed private-target links with literal labels without mutating authored prose.

This helper doesn't build a lookup or decide visibility. Callers must provide the source
context for each prose field and handle unavailable references. Unresolved and malformed links
remain authored text; diagnostic settings don't affect the projection.

## Parameters

### text

`string`

Authored prose.

### mode

`"plain"` \| `"markdown"`

Effective prose mode.

### resolveVisibility

(`reference`, `start`) => `"public"` \| `"private"` \| `"unavailable"`

Resolve a structured reference and its UTF-16 start in the original scope.

### configuration?

[`CssDocConfiguration`](../../classes/CssDocConfiguration.md) = `...`

Active inline-tag vocabulary.

## Returns

[`PublicProseProjection`](../interfaces/PublicProseProjection.md)

Public fragments and whether any visibility lookup was unavailable.
