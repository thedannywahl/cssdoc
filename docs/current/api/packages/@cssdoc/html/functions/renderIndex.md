# Function: renderIndex()

```ts
function renderIndex(
   entries, 
   options?, 
   context?
): string;
```

Defined in: [emitters/html/src/index.ts:542](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L542)

Render a standalone index linking to record pages named `<record-name>.html`. Unsafe destinations
are shown as unlinked names.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Records to list, in display order.

### options?

Index title and whether to include internal records.

#### destinations?

`Readonly`\<`Record`\<`string`, `string`\>\>

#### includeInternal?

`boolean`

#### includePrivate?

`boolean`

#### lookupFor?

(`context`) => [`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

#### title?

`string`

### context?

[`ReferenceRenderContext`](../../cssdoc/interfaces/ReferenceRenderContext.md)

Output destinations and consumer-side provider prefixes.

## Returns

`string`

A complete HTML document.
