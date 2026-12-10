# Function: splitModifierArg()

```ts
function splitModifierArg(rest, configuration?): object;
```

Defined in: [packages/core/src/grammar/headers.ts:225](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/headers.ts#L225)

Split a modifier tag argument into its selector, documented name, and optional description.

## Parameters

### rest

`string`

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md)

## Returns

### description?

```ts
description?: string;
```

Description after the separator, when supplied.

### name

```ts
name: string;
```

Explicit alias or a name derived from the selector.

### selector

```ts
selector: string;
```

The selector portion of the modifier argument.
