# Function: safeProseUrl()

```ts
function safeProseUrl(value, image?): boolean;
```

Defined in: [packages/core/src/prose/url.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/url.ts#L34)

Check whether a decoded Markdown destination is safe for public output.

## Parameters

### value

`string`

The decoded destination.

### image?

`boolean` = `false`

Restrict images to relative or HTTP(S) destinations.

## Returns

`boolean`

Whether the destination is allowed.
