# Function: inspectMigrationConfigCoverage()

```ts
function inspectMigrationConfigCoverage(
   root, 
   configs, 
   sources
): object;
```

Defined in: [packages/config/src/migration/preflight.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/preflight.ts#L64)

Find unselected legacy configs and hash unselected governing configs without writing.
The same nearest-config and extends resolution rules used by the migration runners apply.

## Parameters

### root

`string`

### configs

readonly `string`[]

### sources

readonly `string`[]

## Returns

`object`

### dependencies

```ts
dependencies: object[];
```

### legacy

```ts
legacy: string[];
```
