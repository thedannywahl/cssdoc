# Interface: Diagnostic

Defined in: [packages/providers/src/types.ts:179](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L179)

One diagnostic from an aspect.

## Properties

### aspect

```ts
aspect: string;
```

Defined in: [packages/providers/src/types.ts:181](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L181)

The aspect that produced it (e.g. `modifier`).

***

### data?

```ts
data?: object;
```

Defined in: [packages/providers/src/types.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L199)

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

Defined in: [packages/providers/src/types.ts:193](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L193)

A deterministic source edit, when the rule can be repaired safely.

***

### message

```ts
message: string;
```

Defined in: [packages/providers/src/types.ts:185](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L185)

A human-readable message.

***

### record?

```ts
record?: string;
```

Defined in: [packages/providers/src/types.ts:187](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L187)

The record it concerns, when applicable.

***

### rule

```ts
rule: string;
```

Defined in: [packages/providers/src/types.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L183)

The rule name (e.g. `unknown-modifier`).

***

### severity

```ts
severity: Severity;
```

Defined in: [packages/providers/src/types.ts:191](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L191)

Severity (defaults to `warning`).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/providers/src/types.ts:189](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L189)

The source span, when known (author-side comes from the index; usage-side from the usage).
