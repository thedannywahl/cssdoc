# Function: splitAstPartArg()

```ts
function splitAstPartArg(rest, configuration?): object;
```

Defined in: [packages/core/src/part-identity.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/part-identity.ts#L68)

Parses a part header using CSS selector identity while retaining explicit aliases.

## Parameters

### rest

`string`

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md)

## Returns

`object`

### description?

```ts
description?: string;
```

### name

```ts
name: string;
```

### selector

```ts
selector: string;
```
