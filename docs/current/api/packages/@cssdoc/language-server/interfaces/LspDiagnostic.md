# Interface: LspDiagnostic

Defined in: [servers/language-server/src/service/types.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L74)

A diagnostic; `data.replace` carries a quick-fix replacement when available.

## Properties

### code?

```ts
code?: string;
```

Defined in: [servers/language-server/src/service/types.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L82)

Rule identifier, when available.

***

### codeDescription?

```ts
codeDescription?: object;
```

Defined in: [servers/language-server/src/service/types.ts:84](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L84)

Link to documentation for a catalog diagnostic.

#### href

```ts
href: string;
```

***

### data?

```ts
data?: object;
```

Defined in: [servers/language-server/src/service/types.ts:86](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L86)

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

Defined in: [servers/language-server/src/service/types.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L78)

Human-readable issue description.

***

### range

```ts
range: LspRange;
```

Defined in: [servers/language-server/src/service/types.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L76)

Range where the issue was found.

***

### severity

```ts
severity: 1 | 2;
```

Defined in: [servers/language-server/src/service/types.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L80)

LSP severity: 1 for an error, 2 for a warning.
