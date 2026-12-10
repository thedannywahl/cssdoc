# Function: projectCss()

```ts
function projectCss(source, opts?): string;
```

Defined in: [packages/embedded/src/index.ts:302](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L302)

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
