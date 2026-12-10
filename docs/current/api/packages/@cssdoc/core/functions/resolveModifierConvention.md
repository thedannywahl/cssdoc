# Function: resolveModifierConvention()

```ts
function resolveModifierConvention(input?): ModifierConvention;
```

Defined in: [packages/core/src/modifier.ts:230](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/modifier.ts#L230)

Resolve a preset name or custom object into a fully-populated [ModifierConvention](../interfaces/ModifierConvention.md) (defaults
filled in). No argument resolves to the [DEFAULT\_MODIFIER\_CONVENTION](../variables/DEFAULT_MODIFIER_CONVENTION.md) (BEM).

## Parameters

### input?

[`ModifierConventionInput`](../type-aliases/ModifierConventionInput.md)

A preset name or custom convention; omit to use BEM.

## Returns

[`ModifierConvention`](../interfaces/ModifierConvention.md)

A new convention object with default state and pseudo-element lists and other defaults.

## Throws

If given an unknown preset name.
