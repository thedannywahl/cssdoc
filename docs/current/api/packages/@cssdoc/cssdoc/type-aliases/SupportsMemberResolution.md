# Type Alias: SupportsMemberResolution

```ts
type SupportsMemberResolution = 
  | {
  candidate: SupportsMemberCandidate;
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
  candidates: readonly SupportsMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
  | UnavailableReferenceResolution
  | {
  status: "invalid-subject";
};
```

Defined in: [packages/index/src/reference-types.ts:409](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L409)

Resolution of a CSS supports member reference.

## Union Members

### Type Literal

```ts
{
  candidate: SupportsMemberCandidate;
  status: "resolved";
}
```

#### candidate

```ts
candidate: SupportsMemberCandidate;
```

Matching supports occurrence and its owning record.

#### status

```ts
status: "resolved";
```

Exactly one CSS supports occurrence matches.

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

No record or supports occurrence matches in a complete lookup.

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
  candidates: readonly SupportsMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
```

#### candidates

```ts
candidates: readonly SupportsMemberCandidate[];
```

Matching supports occurrences retained without deduplication.

#### stage

```ts
stage: "member";
```

Member occurrences caused the ambiguity.

#### status

```ts
status: "ambiguous";
```

Multiple supports occurrences match in one record.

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

The authored subject is not a valid CSS supports prelude.
