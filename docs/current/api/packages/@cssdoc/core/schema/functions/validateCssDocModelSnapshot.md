# Function: validateCssDocModelSnapshot()

```ts
function validateCssDocModelSnapshot(value): 
  | ArkErrors
  | CssDocModelSnapshot;
```

Defined in: [packages/core/src/schema.ts:416](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/schema.ts#L416)

Validate a versioned published model snapshot.

## Parameters

### value

`unknown`

An untrusted model snapshot.

## Returns

  \| [`ArkErrors`](../classes/ArkErrors.md)
  \| [`CssDocModelSnapshot`](../interfaces/CssDocModelSnapshot.md)

A validated snapshot or errors with their model paths.
