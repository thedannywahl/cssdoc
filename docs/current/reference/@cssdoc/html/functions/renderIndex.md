# Function: renderIndex()

```ts
function renderIndex(entries, options?): string;
```

Defined in: [emitters/html/src/index.ts:316](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L316)

Render a standalone index linking to record pages named `<record-name>.html`.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Records to list, in display order.

### options?

Index title and whether to include internal records.

#### includeInternal?

`boolean`

#### title?

`string`

## Returns

`string`

A complete HTML document.
