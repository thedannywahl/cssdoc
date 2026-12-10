# Type Alias: NamedMemberResolution

```ts
type NamedMemberResolution = 
  | {
  candidate: NamedMemberCandidate;
  status: "resolved";
}
  | {
  status: "missing";
}
  | {
  candidates: readonly ReferenceCandidate[];
  stage: "record";
  status: "ambiguous";
}
  | {
  candidates: readonly NamedMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
  | UnavailableReferenceResolution
  | {
  status: "invalid-subject";
};
```

Defined in: [packages/index/src/reference-types.ts:196](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L196)

Resolution of the named-member forms supported by [resolveNamedMemberReference](../functions/resolveNamedMemberReference.md).

## Union Members

### Type Literal

```ts
{
  candidate: NamedMemberCandidate;
  status: "resolved";
}
```

#### candidate

```ts
candidate: NamedMemberCandidate;
```

Matching named member and its owning record.

#### status

```ts
status: "resolved";
```

Exactly one named-member occurrence matches.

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

No record or named member matches in a complete lookup.

***

### Type Literal

```ts
{
  candidates: readonly ReferenceCandidate[];
  stage: "record";
  status: "ambiguous";
}
```

#### candidates

```ts
candidates: readonly ReferenceCandidate[];
```

Matching records retained without deduplication.

#### stage

```ts
stage: "record";
```

Record identity caused the ambiguity.

#### status

```ts
status: "ambiguous";
```

Multiple records match before member lookup.

***

### Type Literal

```ts
{
  candidates: readonly NamedMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
```

#### candidates

```ts
candidates: readonly NamedMemberCandidate[];
```

Matching named-member occurrences retained without deduplication.

#### stage

```ts
stage: "member";
```

Member occurrences caused the ambiguity.

#### status

```ts
status: "ambiguous";
```

Multiple named-member occurrences match in one record.

***

`UnavailableReferenceResolution`

***

### Type Literal

```ts
{
  status: "invalid-subject";
}
```

#### status

```ts
status: "invalid-subject";
```

The authored subject is invalid for the requested named-member type.
