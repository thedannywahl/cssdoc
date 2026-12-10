# Function: definitionForClass()

```ts
function definitionForClass(
   base, 
   token, 
   index
): Location | undefined;
```

Defined in: [packages/providers/src/definition.ts:17](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/definition.ts#L17)

Locate the CSS definition relevant to a consumer class token.

## Parameters

### base

`string`

Component base class used to interpret the token.

### token

`string`

Class/modifier token at the usage site.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Source-backed index with locations for this component and its members.

## Returns

[`Location`](../interfaces/Location.md) \| `undefined`

The modifier definition when known, otherwise the component definition. Returns undefined
when source locations aren't available; model-only records don't invent navigation targets.
