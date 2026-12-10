# Function: resolveTargetedModifierRemarks()

```ts
function resolveTargetedModifierRemarks(entry, options?): TargetedModifierRemarks;
```

Defined in: [packages/index/src/targeted-remarks.ts:119](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L119)

Resolves valid `@remarks deprecation|alias {@for ...}` blocks to one matching modifier.

Public-model projection removes private prose before this helper runs. When private output is
explicitly requested, `includePrivate` retains the corresponding targeted guidance.

## Parameters

### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

### options?

#### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

#### includePrivate?

`boolean`

## Returns

[`TargetedModifierRemarks`](../interfaces/TargetedModifierRemarks.md)
