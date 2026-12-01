# Interface: Diagnostic

Defined in: [packages/providers/src/types.ts:169](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L169)

One diagnostic from an aspect.

## Properties

### aspect

```ts
aspect: string;
```

Defined in: [packages/providers/src/types.ts:171](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L171)

The aspect that produced it (e.g. `modifier`).

***

### data?

```ts
data?: object;
```

Defined in: [packages/providers/src/types.ts:189](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L189)

Optional structured payload for consumers. `maskedName` is the class token as it appears in the
linted (possibly projected) source, so the language server can restore an embedded `${…}`
interpolation for display instead of the masked filler.

#### maskedName?

```ts
maskedName?: string;
```

***

### fix?

```ts
fix?: DiagnosticFix;
```

Defined in: [packages/providers/src/types.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L183)

A deterministic source edit, when the rule can be repaired safely.

***

### message

```ts
message: string;
```

Defined in: [packages/providers/src/types.ts:175](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L175)

A human-readable message.

***

### record?

```ts
record?: string;
```

Defined in: [packages/providers/src/types.ts:177](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L177)

The record it concerns, when applicable.

***

### rule

```ts
rule: string;
```

Defined in: [packages/providers/src/types.ts:173](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L173)

The rule name (e.g. `unknown-modifier`).

***

### severity

```ts
severity: Severity;
```

Defined in: [packages/providers/src/types.ts:181](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L181)

Severity (defaults to `warning`).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/providers/src/types.ts:179](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L179)

The source span, when known (author-side comes from the index; usage-side from the usage).
