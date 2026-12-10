# Function: createConfigLoader()

```ts
function createConfigLoader(): (folder) => CssDocConfigFile;
```

Defined in: [packages/config/src/config/loader.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/loader.ts#L26)

Create a caller-owned nearest-config loader with inherited-layer invalidation.

Every lookup searches again for the governing config, so adding/removing a nearer file is visible.
Cached valid configs are reused only while metadata for every inherited layer still matches,
including atomic file replacements. Missing configs aren't cached as valid project configurations.
The cache lives as long as the returned function; use a scoped loader for short-lived hosts.

## Returns

A function accepting a source folder and returning its loaded nearest configuration.

(`folder`) => [`CssDocConfigFile`](../classes/CssDocConfigFile.md)

## Throws

The returned function throws CssDocConfigError for invalid config or inherited layers;
filesystem metadata errors can also propagate. A missing config returns a fileNotFound instance.
