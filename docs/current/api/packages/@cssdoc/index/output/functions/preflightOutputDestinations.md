# Function: preflightOutputDestinations()

```ts
function preflightOutputDestinations(
   entries, 
   outDir, 
   extension, 
   destinations, 
   reserved, 
   directory?
): void;
```

Defined in: [packages/index/src/output.ts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/output.ts#L83)

Preflight record and reserved paths before writing an emitter's output.

## Parameters

### entries

readonly [`CssDocEntry`](../../../core/interfaces/CssDocEntry.md)[]

### outDir

`string`

### extension

`string`

### destinations

`Readonly`\<`Record`\<`string`, `string`\>\> \| `undefined`

### reserved

readonly `string`[]

### directory?

`string` = `""`

## Returns

`void`
