# Function: dialectForFilename()

```ts
function dialectForFilename(filename?): CssDialect;
```

Defined in: [packages/dialects/src/index.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/dialects/src/index.ts#L72)

Infer a supported stylesheet dialect from a case-insensitive filename extension.

## Parameters

### filename?

`string`

Source filename, or undefined when the caller has no filename.

## Returns

[`CssDialect`](../type-aliases/CssDialect.md)

scss, sass, or less for those extensions; css for missing/unrecognized extensions.
Embedded host detection is separate and belongs to `@cssdoc/embedded`.
