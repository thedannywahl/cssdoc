# Function: projectPublicExamples()

```ts
function projectPublicExamples(entry): CssDocEntry;
```

Defined in: [packages/core/src/examples.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L64)

Remove private examples and prose for public serialization.

## Parameters

### entry

[`CssDocEntry`](../interfaces/CssDocEntry.md)

A parsed record, including any private examples.

## Returns

[`CssDocEntry`](../interfaces/CssDocEntry.md)

A public projection without private example content or metadata.
