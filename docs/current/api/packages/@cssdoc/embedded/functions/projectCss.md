# Function: projectCss()

```ts
function projectCss(source, opts?): string;
```

Defined in: [packages/embedded/src/index.ts:662](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L662)

Project a host source down to a CSS string: same length and line structure, with embedded-CSS
regions and outer `/** … */` doc comments kept in place, everything else blanked, and JS `${…}`
interpolations masked. The result feeds any CSS tool with source-accurate positions.

## Parameters

### source

`string`

The complete host-language source.

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) = `{}`

Host detection and CSS template tag options.

## Returns

`string`

The projected CSS, with source offsets and line breaks preserved.
