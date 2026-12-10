# Function: mergeInheritedEntry()

```ts
function mergeInheritedEntry(
   entry, 
   inherited, 
   configuration, 
   providerId?
): CssDocEntry;
```

Defined in: [packages/core/src/inheritance.ts:291](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inheritance.ts#L291)

Apply inherited documentation without changing the child's CSS-derived surface.

## Parameters

### entry

[`CssDocEntry`](../interfaces/CssDocEntry.md)

The child's local model.

### inherited

[`CssDocEntry`](../interfaces/CssDocEntry.md)

The resolved base model.

### configuration

[`CssDocConfiguration`](../classes/CssDocConfiguration.md)

Documentation inheritance policies.

### providerId?

`string`

Consumer-side provider ID when the base belongs to a provider.

## Returns

[`CssDocEntry`](../interfaces/CssDocEntry.md)

A new entry containing the selected inherited documentation.

## Throws

If nested provider provenance cannot be mapped into the consumer's scope.
