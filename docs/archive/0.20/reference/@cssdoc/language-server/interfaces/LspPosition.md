# Interface: LspPosition

Defined in: [servers/language-server/src/service.ts:147](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L147)

A 0-based LSP position.

## Properties

### character

```ts
character: number;
```

Defined in: [servers/language-server/src/service.ts:151](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L151)

Zero-based UTF-16 code-unit offset within the line.

***

### line

```ts
line: number;
```

Defined in: [servers/language-server/src/service.ts:149](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L149)

Zero-based line number.
