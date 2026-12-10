# Interface: Diagnostic

Defined in: [packages/providers/src/types.ts:213](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L213)

One diagnostic from an aspect.

## Properties

### aspect

```ts
aspect: string;
```

Defined in: [packages/providers/src/types.ts:215](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L215)

The aspect that produced it (e.g. `modifier`).

***

### data?

```ts
data?: object;
```

Defined in: [packages/providers/src/types.ts:235](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L235)

Optional structured payload for consumers. `maskedName` is the class token as it appears in the
linted (possibly projected) source, so the language server can restore an embedded `${…}`
interpolation for display instead of the masked filler.

#### maskedName?

```ts
maskedName?: string;
```

Class token as it appears in the linted source.

***

### fix?

```ts
fix?: DiagnosticFix;
```

Defined in: [packages/providers/src/types.ts:229](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L229)

A deterministic source edit, when the rule can be repaired safely.

***

### message

```ts
message: string;
```

Defined in: [packages/providers/src/types.ts:219](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L219)

A human-readable message.

***

### record?

```ts
record?: string;
```

Defined in: [packages/providers/src/types.ts:221](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L221)

The record it concerns, when applicable.

***

### rule

```ts
rule: string;
```

Defined in: [packages/providers/src/types.ts:217](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L217)

The rule name (e.g. `unknown-modifier`).

***

### severity

```ts
severity: Severity;
```

Defined in: [packages/providers/src/types.ts:227](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L227)

Severity (defaults to `warning`).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/providers/src/types.ts:225](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L225)

The source span, when known (author-side comes from the index; usage-side from the usage).

***

### tag?

```ts
tag?: string;
```

Defined in: [packages/providers/src/types.ts:223](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L223)

Canonical authored tag scope for generic tag-aware rules.
