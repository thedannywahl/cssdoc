# Interface: LspLocation

Defined in: [servers/language-server/src/service.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L183)

A definition location (uri from the index's file).

## Properties

### range

```ts
range: LspRange;
```

Defined in: [servers/language-server/src/service.ts:187](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L187)

Range of the definition.

***

### uri?

```ts
uri?: string;
```

Defined in: [servers/language-server/src/service.ts:185](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/servers/language-server/src/service.ts#L185)

Document URI, when available from the index.
