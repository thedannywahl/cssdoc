# Function: maskLeadingBom()

```ts
function maskLeadingBom(source): string;
```

Defined in: [packages/core/src/source.ts:7](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/source.ts#L7)

Masks a leading UTF-8 byte-order mark without shifting UTF-16 source offsets.

## Parameters

### source

`string`

Original source text.

## Returns

`string`

Source text with a leading BOM replaced by one space.
