# Function: resolveModelInput()

```ts
function resolveModelInput(input): CssDocEntry[];
```

Defined in: [packages/embedded/src/index.ts:84](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L84)

Resolve source input to the documentation model without applying output projection.

## Parameters

### input

[`ModelInput`](../interfaces/ModelInput.md)

Parsed entries or source strings with host and dialect options.

## Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

The supplied entries or the parsed model.
