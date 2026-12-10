# Interface: CssDocManifest

Defined in: [packages/index/src/index.ts:196](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L196)

A serializable snapshot of the index (the model plus its file), for tools that consume JSON.

## Properties

### entries

```ts
entries: CssDocEntry[];
```

Defined in: [packages/index/src/index.ts:202](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L202)

Model records in index order.

***

### file?

```ts
file?: string;
```

Defined in: [packages/index/src/index.ts:200](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L200)

Source filename, when supplied.

***

### version

```ts
version: 1;
```

Defined in: [packages/index/src/index.ts:198](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L198)

Manifest format version.
