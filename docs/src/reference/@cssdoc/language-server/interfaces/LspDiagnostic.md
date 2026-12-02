# Interface: LspDiagnostic

Defined in: [servers/language-server/src/service.ts:190](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L190)

A diagnostic; `data.replace` carries a quick-fix replacement when available.

## Properties

### code?

```ts
code?: string;
```

Defined in: [servers/language-server/src/service.ts:198](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L198)

Rule identifier, when available.

***

### data?

```ts
data?: object;
```

Defined in: [servers/language-server/src/service.ts:200](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L200)

Additional data used to create a quick fix.

#### replace?

```ts
replace?: string;
```

Replacement text for the diagnostic range, when a fix is available.

***

### message

```ts
message: string;
```

Defined in: [servers/language-server/src/service.ts:194](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L194)

Human-readable issue description.

***

### range

```ts
range: LspRange;
```

Defined in: [servers/language-server/src/service.ts:192](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L192)

Range where the issue was found.

***

### severity

```ts
severity: 1 | 2;
```

Defined in: [servers/language-server/src/service.ts:196](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L196)

LSP severity: 1 for an error, 2 for a warning.
