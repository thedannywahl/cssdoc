# Function: parseCssDocsWithPartNames()

```ts
function parseCssDocsWithPartNames(css, options?): object;
```

Defined in: [packages/core/src/parse.ts:737](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/parse.ts#L737)

Parses the model and preserves the CSS-derived part identities before authored aliases.

## Parameters

### css

`string`

### options?

[`ParseOptions`](../interfaces/ParseOptions.md) = `{}`

## Returns

`object`

### entries

```ts
entries: CssDocEntry[];
```

### partNames

```ts
partNames: readonly (readonly string[])[];
```
