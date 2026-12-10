# Interface: WriteJsonResult

Defined in: [emitters/json/src/index.ts:82](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L82)

What [writeJson](../functions/writeJson.md) produced.

## Properties

### entries

```ts
entries: CssDocEntry[];
```

Defined in: [emitters/json/src/index.ts:84](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L84)

Visible entries, sorted by name.

***

### indexPath?

```ts
indexPath?: string;
```

Defined in: [emitters/json/src/index.ts:90](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L90)

Path of the record index, when requested.

***

### modelPath

```ts
modelPath: string;
```

Defined in: [emitters/json/src/index.ts:86](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L86)

Path of the whole-model JSON file.

***

### recordPaths

```ts
recordPaths: string[];
```

Defined in: [emitters/json/src/index.ts:88](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L88)

Paths of individual record files, when requested.

***

### schemaPath?

```ts
schemaPath?: string;
```

Defined in: [emitters/json/src/index.ts:92](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L92)

Path of the model schema, when requested.
