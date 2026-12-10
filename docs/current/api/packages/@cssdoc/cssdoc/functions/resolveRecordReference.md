# Function: resolveRecordReference()

```ts
function resolveRecordReference(reference, lookup): RecordReferenceResolution;
```

Defined in: [packages/index/src/reference.ts:187](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L187)

Resolve a reference's record identity without discarding duplicates.

This resolves only the record portion; callers must separately resolve any typed member. An
incomplete or absent required scope is unavailable even when its known candidates appear unique.
A source-qualified lookup is also unavailable when a matching record lacks a source key.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

Parsed record reference.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit source provenance and scope completeness.

## Returns

[`RecordReferenceResolution`](../type-aliases/RecordReferenceResolution.md)

A unique record, missing or ambiguous candidates, or an unavailable scope.
