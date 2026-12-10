# Interface: EmbeddedSyntaxDiagnostic

Defined in: [packages/embedded/src/recovery.ts:21](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L21)

A syntax error encountered while recovering an embedded CSS projection.

## Properties

### column

```ts
column: number;
```

Defined in: [packages/embedded/src/recovery.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L29)

1-based UTF-16 column in the host source.

***

### line

```ts
line: number;
```

Defined in: [packages/embedded/src/recovery.ts:27](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L27)

1-based line in the host source.

***

### message

```ts
message: string;
```

Defined in: [packages/embedded/src/recovery.ts:23](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L23)

The parser's error message.

***

### offset

```ts
offset: number;
```

Defined in: [packages/embedded/src/recovery.ts:31](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L31)

0-based UTF-16 offset in the host source.

***

### reason

```ts
reason: string;
```

Defined in: [packages/embedded/src/recovery.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/recovery.ts#L25)

The parser's reason for the error.
