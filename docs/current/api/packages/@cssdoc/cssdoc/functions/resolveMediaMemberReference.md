# Function: resolveMediaMemberReference()

```ts
function resolveMediaMemberReference(reference, lookup): MediaMemberResolution;
```

Defined in: [packages/index/src/reference.ts:506](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L506)

Resolve a CSS media query from source-preserved occurrences.

Unsupported prelude forms return unavailable rather than a potentially incorrect missing or
unique result. CSS numbers are compared without losing decimal precision.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

A parsed reference with a `media(...)` member.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit source provenance and scope completeness.

## Returns

[`MediaMemberResolution`](../type-aliases/MediaMemberResolution.md)

A resolved media rule, missing or ambiguous candidates, an invalid subject, or unavailable.
