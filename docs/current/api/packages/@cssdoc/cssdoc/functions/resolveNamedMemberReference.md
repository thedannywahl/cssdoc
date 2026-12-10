# Function: resolveNamedMemberReference()

```ts
function resolveNamedMemberReference(reference, lookup): NamedMemberResolution;
```

Defined in: [packages/index/src/reference.ts:344](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L344)

Resolve a named typed member when its owning source retains all member occurrences.

Selector and at-rule-prelude members aren't supported by this function. A source must establish
occurrence completeness, either in the model or in its supplied named-occurrence list.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

A parsed reference with a typed member.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit source provenance and completeness.

## Returns

[`NamedMemberResolution`](../type-aliases/NamedMemberResolution.md)

A resolved member, missing or ambiguous candidates, an invalid subject, or unavailable.
