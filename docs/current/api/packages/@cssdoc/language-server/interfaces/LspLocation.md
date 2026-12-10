# Interface: LspLocation

Defined in: [servers/language-server/src/service/types.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L67)

A definition location (uri from the index's file).

## Properties

### range

```ts
range: LspRange;
```

Defined in: [servers/language-server/src/service/types.ts:71](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L71)

Range of the definition.

***

### uri?

```ts
uri?: string;
```

Defined in: [servers/language-server/src/service/types.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/servers/language-server/src/service/types.ts#L69)

Document URI, when available from the index.
