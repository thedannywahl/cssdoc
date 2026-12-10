# Function: modifiersMatchingSelector()

```ts
function modifiersMatchingSelector<T>(
   modifiers, 
   key, 
   selectorFor
): T[];
```

Defined in: [packages/core/src/selector-normalization.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/selector-normalization.ts#L25)

Returns modifiers whose CSS selector has the supplied canonical identity.

## Type Parameters

### T

`T` *extends* `object`

## Parameters

### modifiers

`Iterable`\<`T`\>

### key

`string`

### selectorFor

(`name`) => `string`

## Returns

`T`[]
