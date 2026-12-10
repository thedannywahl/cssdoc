# Function: validateCssDocModel()

```ts
function validateCssDocModel(value): 
  | CssDocEntry[]
  | ArkErrors;
```

Defined in: [packages/core/src/schema.ts:403](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/schema.ts#L403)

Validate a model without transforming it. Schema inference must stay compatible with the
documented model interfaces in both directions, including their optional field names.

## Parameters

### value

`unknown`

An untrusted model snapshot.

## Returns

  \| [`CssDocEntry`](../../interfaces/CssDocEntry.md)[]
  \| [`ArkErrors`](../classes/ArkErrors.md)

Validated entries or errors with their model paths.
