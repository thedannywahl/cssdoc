# Function: parseCssDocPropertyName()

```ts
function parseCssDocPropertyName(input): CssDocPropertyName | undefined;
```

Defined in: [packages/core/src/property-name.ts:86](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/property-name.ts#L86)

Parses a custom-property subject from a cssdoc tag argument.

## Parameters

### input

`string`

The argument beginning with the authored property name.

## Returns

[`CssDocPropertyName`](../interfaces/CssDocPropertyName.md) \| `undefined`

The authored and canonical name, or `undefined` when the subject is invalid.
