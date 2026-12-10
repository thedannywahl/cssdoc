# Function: writeGeneratedPages()

```ts
function writeGeneratedPages(
   outDir, 
   manifest, 
   previous, 
   current, 
   reserved
): void;
```

Defined in: [packages/index/src/output.ts:145](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/output.ts#L145)

Removes stale owned pages and records the successful build's output.

## Parameters

### outDir

`string`

### manifest

`string`

### previous

readonly `string`[]

### current

readonly `string`[]

### reserved

readonly `string`[]

## Returns

`void`
