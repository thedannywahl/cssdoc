# Function: mapProseReferences()

```ts
function mapProseReferences(
   text, 
   links, 
   renderText, 
   renderLink
): string;
```

Defined in: [packages/index/src/render-reference.ts:136](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L136)

Replaces source-mapped links while preserving text between their UTF-16 ranges.

## Parameters

### text

`string`

### links

readonly [`CssDocProseLink`](../../core/interfaces/CssDocProseLink.md)[]

### renderText

(`text`) => `string`

### renderLink

(`link`) => `string`

## Returns

`string`
