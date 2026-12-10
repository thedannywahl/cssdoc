# Function: resolveContainerMemberReference()

```ts
function resolveContainerMemberReference(reference, lookup): ContainerMemberResolution;
```

Defined in: [packages/index/src/reference.ts:531](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L531)

Resolve a CSS container query from source-preserved occurrences.

Unsupported prelude forms return unavailable rather than a potentially incorrect result.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

A parsed reference with a `container(...)` member.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit source provenance and lookup completeness.

## Returns

[`ContainerMemberResolution`](../type-aliases/ContainerMemberResolution.md)

A resolved container rule, missing or ambiguous candidates, an invalid subject, or unavailable.
