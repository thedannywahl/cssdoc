# Function: projectionDialect()

```ts
function projectionDialect(source, opts?): CssDialect;
```

Defined in: [packages/embedded/src/index.ts:724](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L724)

Choose one parser dialect for the projection: `scss` (including `sass`) wins over `less`, which wins
over `css`. A source with no embedded regions uses `css`.

## Parameters

### source

`string`

The complete host-language source.

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) = `{}`

Host detection and CSS template tag options.

## Returns

`CssDialect`

The dialect selected for the combined projection.
