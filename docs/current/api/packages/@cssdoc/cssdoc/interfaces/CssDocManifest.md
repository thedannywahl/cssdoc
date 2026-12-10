# Interface: CssDocManifest

Defined in: [packages/index/src/model-types.ts:240](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L240)

A serializable snapshot of the index (the model plus its file), for tools that consume JSON.

## Properties

### entries

```ts
entries: CssDocEntry[];
```

Defined in: [packages/index/src/model-types.ts:246](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L246)

Model records in index order.

***

### file?

```ts
file?: string;
```

Defined in: [packages/index/src/model-types.ts:244](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L244)

Source filename, when supplied.

***

### version

```ts
version: 1;
```

Defined in: [packages/index/src/model-types.ts:242](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L242)

Manifest format version.
