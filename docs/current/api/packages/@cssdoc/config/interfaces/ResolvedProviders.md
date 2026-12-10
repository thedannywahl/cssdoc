# Interface: ResolvedProviders

Defined in: [packages/config/src/providers.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L57)

The upstream components a config consumes, plus a resolver for links to their rendered pages.

## Properties

### byId

```ts
byId: ReadonlyMap<string, ResolvedProvider>;
```

Defined in: [packages/config/src/providers.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L69)

Resolved entries and availability for each explicitly named provider.

***

### complete

```ts
complete: boolean;
```

Defined in: [packages/config/src/providers.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L63)

Whether every declared provider path was resolved and loaded successfully.

***

### entries

```ts
entries: CssDocEntry[];
```

Defined in: [packages/config/src/providers.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L59)

Every component/record the declared providers document.

***

### href

```ts
href: (className) => string | undefined;
```

Defined in: [packages/config/src/providers.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L65)

The doc-page URL for a class, from the owning provider's `baseHref` (`undefined` if none).

#### Parameters

##### className

`string`

#### Returns

`string` \| `undefined`

***

### messages

```ts
messages: string[];
```

Defined in: [packages/config/src/providers.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L67)

Resolution problems (missing file, parse/JSON error), one per provider that failed.

***

### sourcePaths

```ts
sourcePaths: readonly string[];
```

Defined in: [packages/config/src/providers.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L61)

Absolute paths resolved for provider inputs, including files that failed to load.
