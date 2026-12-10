# Function: resolveSupportsMemberReference()

```ts
function resolveSupportsMemberReference(reference, lookup): SupportsMemberResolution;
```

Defined in: [packages/index/src/reference.ts:557](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L557)

Resolve a CSS supports query from source-preserved occurrences.

Values whose case sensitivity can't be established don't produce a definite match or absence.
Unsupported query forms make the lookup unavailable.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

A parsed reference with a `supports(...)` member.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit source provenance and lookup completeness.

## Returns

[`SupportsMemberResolution`](../type-aliases/SupportsMemberResolution.md)

A resolved supports rule, missing or ambiguous candidates, an invalid subject, or unavailable.
