# Interface: Diagnostic

Defined in: [packages/providers/src/types.ts:170](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L170)

One diagnostic from an aspect.

## Properties

### aspect

```ts
aspect: string;
```

Defined in: [packages/providers/src/types.ts:172](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L172)

The aspect that produced it (e.g. `modifier`).

***

### data?

```ts
data?: object;
```

Defined in: [packages/providers/src/types.ts:190](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L190)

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

Defined in: [packages/providers/src/types.ts:184](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L184)

A deterministic source edit, when the rule can be repaired safely.

***

### message

```ts
message: string;
```

Defined in: [packages/providers/src/types.ts:176](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L176)

A human-readable message.

***

### record?

```ts
record?: string;
```

Defined in: [packages/providers/src/types.ts:178](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L178)

The record it concerns, when applicable.

***

### rule

```ts
rule: string;
```

Defined in: [packages/providers/src/types.ts:174](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L174)

The rule name (e.g. `unknown-modifier`).

***

### severity

```ts
severity: Severity;
```

Defined in: [packages/providers/src/types.ts:182](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L182)

Severity (defaults to `warning`).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/providers/src/types.ts:180](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L180)

The source span, when known (author-side comes from the index; usage-side from the usage).
