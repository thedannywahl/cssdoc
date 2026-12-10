# Function: customPropertyReferenceSites()

```ts
function customPropertyReferenceSites(css, lineComments?): CustomPropertyReferenceSite[];
```

Defined in: [packages/providers/src/custom-property-sites.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/custom-property-sites.ts#L69)

Finds the first argument of each CSS `var()` function, excluding strings and comments.

## Parameters

### css

`string`

CSS or an offset-preserving embedded CSS projection.

### lineComments?

`boolean` = `false`

Whether the dialect supports `//` comments.

## Returns

[`CustomPropertyReferenceSite`](../interfaces/CustomPropertyReferenceSite.md)[]

Referenced property names and source offsets.
