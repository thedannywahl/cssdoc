# Function: definitionForCustomProperty()

```ts
function definitionForCustomProperty(name, index): Location | undefined;
```

Defined in: [packages/providers/src/definition.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/definition.ts#L32)

Locate a declared custom property's CSS registration.

## Parameters

### name

`string`

Canonical custom-property name including its -- prefix.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Index with registration locations from source CSS.

## Returns

[`Location`](../interfaces/Location.md) \| `undefined`

A file/span location, or undefined for unknown properties or unavailable source evidence.
