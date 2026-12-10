# Function: resolveScopeMemberReference()

```ts
function resolveScopeMemberReference(reference, lookup): ScopeMemberResolution;
```

Defined in: [packages/index/src/reference.ts:474](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L474)

Resolve a CSS scope using occurrences collected from the record's owned rules.

A model-only index has no scope occurrence data and returns unavailable.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

A parsed reference with a `scope(...)` member.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit source provenance and scope completeness.

## Returns

[`ScopeMemberResolution`](../type-aliases/ScopeMemberResolution.md)

A resolved scope, missing or ambiguous candidates, an invalid subject, or unavailable.
