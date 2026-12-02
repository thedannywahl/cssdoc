# Function: buildCustomMediaDeclarations()

```ts
function buildCustomMediaDeclarations(entries, options?): string;
```

Defined in: [packages/core/src/customMedia.ts:113](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/customMedia.ts#L113)

Compile profile references found in `@structure` into CSS `@custom-media` declarations.

Profiles default to `true` so the declaration is valid CSS immediately:

`@custom-media --top-nav true;`

## Parameters

### entries

readonly [`CssDocEntry`](../interfaces/CssDocEntry.md)[]

### options?

[`BuildCustomMediaOptions`](../interfaces/BuildCustomMediaOptions.md) = `{}`

## Returns

`string`
