# Function: resolveProjectModelInput()

```ts
function resolveProjectModelInput<T>(input): CssDocEntry[] | T;
```

Defined in: [packages/embedded/src/index.ts:116](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L116)

Select a resolved project or parse source input, rejecting conflicting options.

## Type Parameters

### T

`T` *extends* `object`

## Parameters

### input

`Omit`\<[`ModelInput`](../interfaces/ModelInput.md), `"css"`\> & `object`

A project or model input.

## Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[] \| `T`

The project or the parsed model.

## Throws

If project and source input are supplied together.
