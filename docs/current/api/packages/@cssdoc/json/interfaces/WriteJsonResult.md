# Interface: WriteJsonResult

Defined in: [emitters/json/src/index.ts:122](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L122)

What [writeJson](../functions/writeJson.md) produced.

## Properties

### entries

```ts
entries: CssDocEntry[];
```

Defined in: [emitters/json/src/index.ts:124](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L124)

Visible entries, sorted by name.

***

### indexPath?

```ts
indexPath?: string;
```

Defined in: [emitters/json/src/index.ts:130](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L130)

Path of the record index, when requested.

***

### modelPath

```ts
modelPath: string;
```

Defined in: [emitters/json/src/index.ts:126](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L126)

Path of the whole-model JSON file.

***

### recordPaths

```ts
recordPaths: string[];
```

Defined in: [emitters/json/src/index.ts:128](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L128)

Paths of individual record files, when requested.

***

### schemaPath?

```ts
schemaPath?: string;
```

Defined in: [emitters/json/src/index.ts:132](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L132)

Path of the model schema, when requested.
