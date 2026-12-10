# Function: rootCompound()

```ts
function rootCompound(
   branch, 
   base, 
   ampBase?, 
   modifiers?, 
   typeRoot?, 
   authoredSelector?
): string | undefined;
```

Defined in: [packages/core/src/parse/scope.ts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/parse/scope.ts#L89)

Returns the root's final compound, excluding ancestor and descendant surfaces.

## Parameters

### branch

`string`

### base

`string`

### ampBase?

`string`

### modifiers?

readonly `string`[] = `[]`

### typeRoot?

`boolean` = `false`

### authoredSelector?

`string`

## Returns

`string` \| `undefined`
