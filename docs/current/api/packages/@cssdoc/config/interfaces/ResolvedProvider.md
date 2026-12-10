# Interface: ResolvedProvider

Defined in: [packages/config/src/providers.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L73)

One provider's resolved records and availability.

## Properties

### complete

```ts
complete: boolean;
```

Defined in: [packages/config/src/providers.ts:77](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L77)

Whether all configured inputs were loaded.

***

### entries

```ts
entries: readonly CssDocEntry[];
```

Defined in: [packages/config/src/providers.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L75)

Records loaded from this provider.

***

### messages

```ts
messages: readonly string[];
```

Defined in: [packages/config/src/providers.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L79)

Resolution failures specific to this provider.
