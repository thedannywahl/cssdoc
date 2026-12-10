# Type Alias: SelectorMemberResolution

```ts
type SelectorMemberResolution = 
  | {
  candidate: SelectorMemberCandidate;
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
  candidates: readonly SelectorMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
  | UnavailableReferenceResolution
  | {
  status: "invalid-subject";
};
```

Defined in: [packages/index/src/reference-types.ts:238](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L238)

Resolution of a selector-backed member reference.

## Union Members

### Type Literal

```ts
{
  candidate: SelectorMemberCandidate;
  status: "resolved";
}
```

#### candidate

```ts
candidate: SelectorMemberCandidate;
```

Matching selector occurrence and its owning record.

#### status

```ts
status: "resolved";
```

Exactly one selector-backed occurrence matches.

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

No record or selector occurrence matches in a complete lookup.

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
  candidates: readonly SelectorMemberCandidate[];
  stage: "member";
  status: "ambiguous";
}
```

#### candidates

```ts
candidates: readonly SelectorMemberCandidate[];
```

Matching selector occurrences retained without deduplication.

#### stage

```ts
stage: "member";
```

Member occurrences caused the ambiguity.

#### status

```ts
status: "ambiguous";
```

Multiple selector-backed occurrences match in one record.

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

The authored subject is not a valid selector for the requested member type.
