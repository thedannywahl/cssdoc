# Interface: ResolvedProviders

Defined in: [packages/config/src/providers.ts:40](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/providers.ts#L40)

The upstream components a config consumes, plus a resolver for links to their rendered pages.

## Properties

### entries

```ts
entries: CssDocEntry[];
```

Defined in: [packages/config/src/providers.ts:42](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/providers.ts#L42)

Every component/record the declared providers document.

***

### href

```ts
href: (className) => string | undefined;
```

Defined in: [packages/config/src/providers.ts:44](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/providers.ts#L44)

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

Defined in: [packages/config/src/providers.ts:46](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/providers.ts#L46)

Resolution problems (missing file, parse/JSON error), one per provider that failed.
