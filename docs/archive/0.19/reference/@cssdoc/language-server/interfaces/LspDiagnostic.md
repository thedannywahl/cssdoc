# Interface: LspDiagnostic

Defined in: [servers/language-server/src/service.ts:122](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/servers/language-server/src/service.ts#L122)

A diagnostic; `data.replace` carries a quick-fix replacement when available.

## Properties

### code?

```ts
code?: string;
```

Defined in: [servers/language-server/src/service.ts:126](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/servers/language-server/src/service.ts#L126)

***

### data?

```ts
data?: object;
```

Defined in: [servers/language-server/src/service.ts:127](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/servers/language-server/src/service.ts#L127)

#### replace?

```ts
replace?: string;
```

***

### message

```ts
message: string;
```

Defined in: [servers/language-server/src/service.ts:124](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/servers/language-server/src/service.ts#L124)

***

### range

```ts
range: LspRange;
```

Defined in: [servers/language-server/src/service.ts:123](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/servers/language-server/src/service.ts#L123)

***

### severity

```ts
severity: 1 | 2;
```

Defined in: [servers/language-server/src/service.ts:125](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/servers/language-server/src/service.ts#L125)
