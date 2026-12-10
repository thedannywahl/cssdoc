# Interface: ReferenceCandidate

Defined in: [packages/index/src/reference-types.ts:97](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L97)

A record candidate with its portable source provenance.

## Properties

### membersComplete?

```ts
membersComplete?: boolean;
```

Defined in: [packages/index/src/reference-types.ts:105](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L105)

Whether this source retains all named member occurrences.

***

### namedMemberOccurrences?

```ts
namedMemberOccurrences?: readonly NamedMemberOccurrence[];
```

Defined in: [packages/index/src/reference-types.ts:107](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L107)

Named occurrences supplied for this particular record, before deduplication.

***

### namedMembersAvailable?

```ts
namedMembersAvailable?: boolean;
```

Defined in: [packages/index/src/reference-types.ts:109](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L109)

Whether a supplied named-occurrence map contains this record.

***

### providerId?

```ts
providerId?: string;
```

Defined in: [packages/index/src/reference-types.ts:103](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L103)

Provider ID for a provider-scoped lookup.

***

### record

```ts
record: RecordInfo;
```

Defined in: [packages/index/src/reference-types.ts:99](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L99)

Indexed record, including its source spans where available.

***

### selectorMemberOccurrences?

```ts
selectorMemberOccurrences?: readonly SelectorMemberOccurrence[];
```

Defined in: [packages/index/src/reference-types.ts:111](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L111)

Selector occurrences supplied for this particular record.

***

### selectorMembersComplete?

```ts
selectorMembersComplete?: boolean;
```

Defined in: [packages/index/src/reference-types.ts:113](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L113)

Whether the selector occurrences are complete.

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/index/src/reference-types.ts:101](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L101)

Source key explicitly supplied for its index.
