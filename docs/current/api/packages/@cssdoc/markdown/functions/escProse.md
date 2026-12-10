# Function: escProse()

```ts
function escProse(text): string;
```

Defined in: [emitters/markdown/src/prose.ts:232](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/prose.ts#L232)

Escape prose for VitePress markdown (which compiles through Vue's SFC parser): a raw `<tag>` reads as
an HTML element and `{{ }}` as interpolation. Code stays literal, including in Vue templates.

## Parameters

### text

`string`

## Returns

`string`
