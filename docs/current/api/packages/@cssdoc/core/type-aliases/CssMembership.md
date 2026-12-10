# Type Alias: CssMembership

```ts
type CssMembership = 
  | {
  conflict: boolean;
  implied: boolean;
  missingReciprocity: boolean;
  parent: {
     kind: CssRecordKind;
     name: string;
     providerId?: string;
     sourceKey?: string;
  };
  reciprocal: boolean;
  restricted: boolean;
  restrictionMismatch: boolean;
  status: "resolved";
}
  | {
  reason: "conflict" | "incomplete" | "invalid";
  status: "unresolved";
};
```

Defined in: [packages/core/src/model.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L34)

Resolved or inconclusive family membership for a record.

## Union Members

### Type Literal

```ts
{
  conflict: boolean;
  implied: boolean;
  missingReciprocity: boolean;
  parent: {
     kind: CssRecordKind;
     name: string;
     providerId?: string;
     sourceKey?: string;
  };
  reciprocal: boolean;
  restricted: boolean;
  restrictionMismatch: boolean;
  status: "resolved";
}
```

#### conflict

```ts
conflict: boolean;
```

Explicit claims conflict.

#### implied

```ts
implied: boolean;
```

The relationship was inferred from a dotted name.

#### missingReciprocity

```ts
missingReciprocity: boolean;
```

The selected policy requires a missing reciprocal claim.

#### parent

```ts
parent: object;
```

Selected parent identity and source provenance.

##### parent.kind

```ts
kind: CssRecordKind;
```

Parent record kind.

##### parent.name

```ts
name: string;
```

Parent record name.

##### parent.providerId?

```ts
providerId?: string;
```

Provider containing the parent, when applicable.

##### parent.sourceKey?

```ts
sourceKey?: string;
```

Portable source key, when available.

#### reciprocal

```ts
reciprocal: boolean;
```

Both sides explicitly declare the pair.

#### restricted

```ts
restricted: boolean;
```

The selected pair is restricted.

#### restrictionMismatch

```ts
restrictionMismatch: boolean;
```

Explicit sides disagree about restriction.

#### status

```ts
status: "resolved";
```

One parent was selected.

***

### Type Literal

```ts
{
  reason: "conflict" | "incomplete" | "invalid";
  status: "unresolved";
}
```

#### reason

```ts
reason: "conflict" | "incomplete" | "invalid";
```

Why the relationship is inconclusive.

#### status

```ts
status: "unresolved";
```

A parent could not be selected.
