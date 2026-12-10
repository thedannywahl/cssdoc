# Type Alias: ScopeMemberResolution

```ts
type ScopeMemberResolution = 
  | {
  candidate: ScopeMemberCandidate;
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
  candidates: readonly ScopeMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
  | UnavailableReferenceResolution
  | {
  status: "invalid-subject";
};
```

Defined in: [packages/index/src/reference-types.ts:283](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L283)

Resolution of a CSS scope member reference.

## Union Members

### Type Literal

```ts
{
  candidate: ScopeMemberCandidate;
  status: "resolved";
}
```

#### candidate

```ts
candidate: ScopeMemberCandidate;
```

Matching scope occurrence and its owning record.

#### status

```ts
status: "resolved";
```

Exactly one CSS scope occurrence matches.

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

No record or scope occurrence matches in a complete lookup.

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
  candidates: readonly ScopeMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
```

#### candidates

```ts
candidates: readonly ScopeMemberCandidate[];
```

Matching scope occurrences retained without deduplication.

#### stage

```ts
stage: "member";
```

Member occurrences caused the ambiguity.

#### status

```ts
status: "ambiguous";
```

Multiple scope occurrences match in one record.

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

The authored subject is not a valid CSS scope prelude.
