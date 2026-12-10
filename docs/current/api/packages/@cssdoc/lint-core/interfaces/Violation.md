# Interface: Violation

Defined in: [packages/lint-core/src/index.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L62)

One rule violation.

## Properties

### fix?

```ts
fix?: DiagnosticFix;
```

Defined in: [packages/lint-core/src/index.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L78)

A deterministic source edit, when the rule can be repaired safely.

***

### line

```ts
line: number;
```

Defined in: [packages/lint-core/src/index.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L72)

The 1-based source line of the violation.

***

### message

```ts
message: string;
```

Defined in: [packages/lint-core/src/index.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L66)

A human-readable message.

***

### record

```ts
record: string;
```

Defined in: [packages/lint-core/src/index.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L68)

The record (component/utility/…) the violation is about.

***

### rule

```ts
rule: AuthorRuleId;
```

Defined in: [packages/lint-core/src/index.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L64)

Which rule fired.

***

### severity

```ts
severity: Severity;
```

Defined in: [packages/lint-core/src/index.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L76)

The resolved severity (`error` or `warning`).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/lint-core/src/index.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L74)

The full source range, when known — lets a host highlight just the offending span.

***

### tag?

```ts
tag?: string;
```

Defined in: [packages/lint-core/src/index.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L70)

Canonical authored tag scope for generic tag-aware rules.
