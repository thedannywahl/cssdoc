# Function: resolveSelectorMemberReference()

```ts
function resolveSelectorMemberReference(reference, lookup): SelectorMemberResolution;
```

Defined in: [packages/index/src/reference.ts:445](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L445)

Resolve a selector surface from explicit, complete occurrences rather than derived model names.

Unsupported CSS parser forms and unavailable occurrences produce an unavailable result rather
than guessing whether a selector is absent or unique.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

A parsed reference with a selector-backed typed member.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit source provenance, completeness, and occurrence lists.

## Returns

[`SelectorMemberResolution`](../type-aliases/SelectorMemberResolution.md)

A resolved surface, missing or ambiguous candidates, an invalid subject, or unavailable.
