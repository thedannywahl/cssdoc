# Function: resolveModifierConvention()

```ts
function resolveModifierConvention(input?): ModifierConvention;
```

Defined in: [packages/core/src/modifier.ts:168](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/modifier.ts#L168)

Resolve a preset name or custom object into a fully-populated [ModifierConvention](../interfaces/ModifierConvention.md) (defaults
filled in). No argument resolves to the [DEFAULT\_MODIFIER\_CONVENTION](../variables/DEFAULT_MODIFIER_CONVENTION.md) (BEM).

## Parameters

### input?

[`ModifierConventionInput`](../type-aliases/ModifierConventionInput.md)

## Returns

[`ModifierConvention`](../interfaces/ModifierConvention.md)

## Throws

If given an unknown preset name.
