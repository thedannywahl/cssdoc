# Function: resolveMembershipEntries()

```ts
function resolveMembershipEntries(lookup, policy?): ReadonlyMap<RecordInfo, CssDocEntry>;
```

Defined in: [packages/index/src/membership.ts:441](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L441)

Attach serializable membership outcomes to indexed workspace entries.

## Parameters

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Authoring workspace and provider scopes.

### policy?

[`MembershipPolicy`](../interfaces/MembershipPolicy.md) = `{}`

Conflict and reciprocity choices.

## Returns

`ReadonlyMap`\<[`RecordInfo`](../interfaces/RecordInfo.md), [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)\>

Entries keyed by the original workspace records.
