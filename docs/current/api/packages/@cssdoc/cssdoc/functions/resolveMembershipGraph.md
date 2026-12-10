# Function: resolveMembershipGraph()

```ts
function resolveMembershipGraph(lookup, policy?): ReadonlyMap<RecordInfo, MembershipResolution>;
```

Defined in: [packages/index/src/membership.ts:392](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L392)

Resolves all known membership claims, preserving incomplete and conflicting results.

Results are keyed by the original records and retain private authoring data.

## Parameters

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Workspace and provider sources with their completeness.

### policy?

[`MembershipPolicy`](../interfaces/MembershipPolicy.md) = `{}`

Conflict and reciprocity choices.

## Returns

`ReadonlyMap`\<[`RecordInfo`](../interfaces/RecordInfo.md), [`MembershipResolution`](../type-aliases/MembershipResolution.md)\>

One resolution per indexed record.
