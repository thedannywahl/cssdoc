# Interface: ReferenceSource

Defined in: [packages/index/src/reference-types.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L57)

One indexed source and its explicitly assigned portable source key, when available.

## Properties

### index

```ts
index: CssDocIndex;
```

Defined in: [packages/index/src/reference-types.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L59)

Index whose records are candidates in this source.

***

### membersComplete?

```ts
membersComplete?: boolean;
```

Defined in: [packages/index/src/reference-types.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L63)

Whether named member occurrences are complete, either in the model or the occurrence map.

***

### namedMemberOccurrences?

```ts
namedMemberOccurrences?: ReadonlyMap<RecordInfo, readonly NamedMemberOccurrence[]>;
```

Defined in: [packages/index/src/reference-types.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L68)

Occurrences for records whose model has collapsed duplicates. When provided, a record missing
from this map has unavailable members; use an empty list if it has no named surfaces.

***

### selectorMemberOccurrences?

```ts
selectorMemberOccurrences?: ReadonlyMap<RecordInfo, readonly SelectorMemberOccurrence[]>;
```

Defined in: [packages/index/src/reference-types.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L73)

Selector occurrences, keyed by the source index's records. An absent record is unavailable,
not empty; provide an empty list for a complete record with no selector-backed surfaces.

***

### selectorMembersComplete?

```ts
selectorMembersComplete?: boolean;
```

Defined in: [packages/index/src/reference-types.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L75)

Whether the selector occurrence map contains every relevant occurrence. Defaults to false.

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/index/src/reference-types.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L61)

Project-relative or explicitly assigned virtual key; never inferred from an absolute path.
