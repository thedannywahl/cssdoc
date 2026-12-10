# Function: readGeneratedPages()

```ts
function readGeneratedPages(
   outDir, 
   manifest, 
   extension, 
   accepts
): string[];
```

Defined in: [packages/index/src/output.ts:117](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/output.ts#L117)

Loads and preflights the paths owned by an emitter's previous build.

## Parameters

### outDir

`string`

### manifest

`string`

### extension

`string`

### accepts

(`path`) => `boolean`

## Returns

`string`[]
