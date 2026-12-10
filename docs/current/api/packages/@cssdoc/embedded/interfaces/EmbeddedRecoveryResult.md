# Interface: EmbeddedRecoveryResult

Defined in: [packages/embedded/src/recovery.ts:35](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L35)

Records recovered from embedded CSS and the errors that made recovery necessary.

## Properties

### diagnostics

```ts
diagnostics: EmbeddedSyntaxDiagnostic[];
```

Defined in: [packages/embedded/src/recovery.ts:39](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L39)

Syntax errors; a nonempty array means the records may be incomplete.

***

### entries

```ts
entries: CssDocEntry[];
```

Defined in: [packages/embedded/src/recovery.ts:37](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L37)

Records from regions that could be parsed safely.

***

### parse

```ts
parse: CssParse;
```

Defined in: [packages/embedded/src/recovery.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L43)

Parser for the recovered projection and its embedded dialects.

***

### projection

```ts
projection: string;
```

Defined in: [packages/embedded/src/recovery.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L41)

Offset-preserving projection with unrecoverable content masked.
