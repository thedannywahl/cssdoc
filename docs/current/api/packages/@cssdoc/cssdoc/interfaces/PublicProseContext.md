# Interface: PublicProseContext

Defined in: [packages/index/src/public-model.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L19)

Source context for a prose field being projected.

## Properties

### entry

```ts
entry: CssDocEntry;
```

Defined in: [packages/index/src/public-model.ts:21](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L21)

Original, unprojected record.

***

### inheritedFrom?

```ts
inheritedFrom?: string;
```

Defined in: [packages/index/src/public-model.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L25)

Source record for inherited prose, when applicable.

***

### inheritedFromFile?

```ts
inheritedFromFile?: string;
```

Defined in: [packages/index/src/public-model.ts:27](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L27)

Source file for inherited prose, when available.

***

### inheritedFromProvider?

```ts
inheritedFromProvider?: string;
```

Defined in: [packages/index/src/public-model.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L29)

Provider containing inherited prose, when applicable.

***

### path

```ts
path: string;
```

Defined in: [packages/index/src/public-model.ts:23](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L23)

Field path within the record.
