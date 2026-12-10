# Interface: LspPosition

Defined in: [servers/language-server/src/service/types.ts:12](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L12)

A 0-based LSP position.

## Properties

### character

```ts
character: number;
```

Defined in: [servers/language-server/src/service/types.ts:16](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L16)

Zero-based UTF-16 code-unit offset within the line.

***

### line

```ts
line: number;
```

Defined in: [servers/language-server/src/service/types.ts:14](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L14)

Zero-based line number.
