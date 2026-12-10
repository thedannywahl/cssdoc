# Function: resolveProvidersOrThrow()

```ts
function resolveProvidersOrThrow(config): ResolvedProviders;
```

Defined in: [packages/config/src/providers.ts:423](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L423)

Resolve providers for a lint host, rejecting incomplete provider sets.

## Parameters

### config

[`CssDocConfigFile`](../classes/CssDocConfigFile.md)

The config declaring the providers.

## Returns

[`ResolvedProviders`](../interfaces/ResolvedProviders.md)

Resolved provider entries and links.
