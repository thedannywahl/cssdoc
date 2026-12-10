# Type Alias: RecordReferenceResolution

```ts
type RecordReferenceResolution = 
  | {
  candidate: ReferenceCandidate;
  status: "resolved";
}
  | {
  status: "missing";
}
  | {
  candidates: readonly ReferenceCandidate[];
  status: "ambiguous";
}
  | UnavailableReferenceResolution;
```

Defined in: [packages/index/src/reference-types.ts:133](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L133)

Result of resolving the record portion of a reference.

## Union Members

### Type Literal

```ts
{
  candidate: ReferenceCandidate;
  status: "resolved";
}
```

#### candidate

```ts
candidate: ReferenceCandidate;
```

Matching record and its source provenance.

#### status

```ts
status: "resolved";
```

Exactly one record matches in a complete lookup scope.

***

### Type Literal

```ts
{
  status: "missing";
}
```

#### status

```ts
status: "missing";
```

No record matches in a complete lookup scope.

***

### Type Literal

```ts
{
  candidates: readonly ReferenceCandidate[];
  status: "ambiguous";
}
```

#### candidates

```ts
candidates: readonly ReferenceCandidate[];
```

Matching records retained without deduplication.

#### status

```ts
status: "ambiguous";
```

Multiple records match in a complete lookup scope.

***

`UnavailableReferenceResolution`
