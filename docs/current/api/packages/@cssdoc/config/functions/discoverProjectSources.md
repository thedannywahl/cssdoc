# Function: discoverProjectSources()

```ts
function discoverProjectSources(config): string[];
```

Defined in: [packages/config/src/project/sources.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/sources.ts#L74)

Resolve a config's project sources into absolute file paths. Explicit globs retain their order,
with matches sorted within each glob; default discovery sorts the entire result.

## Parameters

### config

[`CssDocConfigFile`](../classes/CssDocConfigFile.md)

Governing configuration.

## Returns

`string`[]

Project source paths.

## Throws

If the configuration or a source glob is invalid.
