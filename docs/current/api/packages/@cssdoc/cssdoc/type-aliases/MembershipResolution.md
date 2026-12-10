# Type Alias: MembershipResolution

```ts
type MembershipResolution = 
  | {
  claims: readonly MembershipClaim[];
  conflict: boolean;
  implied: boolean;
  missingReciprocity: boolean;
  parent: RecordInfo;
  reciprocal: boolean;
  restricted: boolean;
  restrictionMismatch: boolean;
  status: "resolved";
}
  | {
  claims: readonly MembershipClaim[];
  reason: "conflict" | "incomplete" | "invalid";
  status: "unresolved";
}
  | {
  claims: readonly MembershipClaim[];
  status: "none";
};
```

Defined in: [packages/index/src/membership.ts:40](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L40)

Membership resolution for a child record.

## Union Members

### Type Literal

```ts
{
  claims: readonly MembershipClaim[];
  conflict: boolean;
  implied: boolean;
  missingReciprocity: boolean;
  parent: RecordInfo;
  reciprocal: boolean;
  restricted: boolean;
  restrictionMismatch: boolean;
  status: "resolved";
}
```

#### claims

```ts
claims: readonly MembershipClaim[];
```

All relevant authored claims, including competing claims.

#### conflict

```ts
conflict: boolean;
```

Explicit claims disagree even though the policy selected a parent.

#### implied

```ts
implied: boolean;
```

The relationship came from a dotted name rather than an authored claim.

#### missingReciprocity

```ts
missingReciprocity: boolean;
```

Policy requires, but the pair lacks, reciprocal declarations.

#### parent

```ts
parent: RecordInfo;
```

Selected parent record.

#### reciprocal

```ts
reciprocal: boolean;
```

Both sides explicitly declare this pair.

#### restricted

```ts
restricted: boolean;
```

Effective restriction from either explicit side of the selected pair.

#### restrictionMismatch

```ts
restrictionMismatch: boolean;
```

Both sides explicitly declare the pair with different restriction markers.

#### status

```ts
status: "resolved";
```

A single parent was established under the configured policy.

***

### Type Literal

```ts
{
  claims: readonly MembershipClaim[];
  reason: "conflict" | "incomplete" | "invalid";
  status: "unresolved";
}
```

#### claims

```ts
claims: readonly MembershipClaim[];
```

All known relevant claims.

#### reason

```ts
reason: "conflict" | "incomplete" | "invalid";
```

Why no parent can be selected.

#### status

```ts
status: "unresolved";
```

Claims cannot establish a unique parent, or a required scope is unavailable.

***

### Type Literal

```ts
{
  claims: readonly MembershipClaim[];
  status: "none";
}
```

#### claims

```ts
claims: readonly MembershipClaim[];
```

Known explicit claims, if any.

#### status

```ts
status: "none";
```

No explicit or implied parent is established.
