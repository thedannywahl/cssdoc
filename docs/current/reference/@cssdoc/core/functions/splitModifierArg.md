# Function: splitModifierArg()

```ts
function splitModifierArg(rest): object;
```

Defined in: [packages/core/src/grammar.ts:1061](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L1061)

Split a modifier tag argument into its selector, alias or derived name, and optional description.

## Parameters

### rest

`string`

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
