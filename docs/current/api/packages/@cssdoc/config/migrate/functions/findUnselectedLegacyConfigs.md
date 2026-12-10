# Function: findUnselectedLegacyConfigs()

```ts
function findUnselectedLegacyConfigs(
   root, 
   configs, 
   sources
): string[];
```

Defined in: [packages/config/src/migration/preflight.ts:97](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/preflight.ts#L97)

Find legacy configs needed by selected configs or their sources that weren't explicitly selected.

## Parameters

### root

`string`

### configs

readonly `string`[]

### sources

readonly `string`[]

## Returns

`string`[]
