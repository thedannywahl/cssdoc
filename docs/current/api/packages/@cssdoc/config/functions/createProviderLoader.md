# Function: createProviderLoader()

```ts
function createProviderLoader(): (config) => ResolvedProviders;
```

Defined in: [packages/config/src/providers.ts:408](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L408)

Create a cached provider loader that rejects incomplete provider sets.

## Returns

A loader for lint hosts.

(`config`) => [`ResolvedProviders`](../interfaces/ResolvedProviders.md)
