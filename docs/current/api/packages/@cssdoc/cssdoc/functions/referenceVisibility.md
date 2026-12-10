# Function: referenceVisibility()

```ts
function referenceVisibility(reference, lookup): "public" | "private" | "unavailable";
```

Defined in: [packages/index/src/prose-projection.ts:357](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L357)

Determine a reference's visibility using its complete source and provider lookup context.

Missing, ambiguous, unsupported, or incomplete targets are unavailable, not public.

## Parameters

### reference

[`CssDocReference`](../../core/interfaces/CssDocReference.md)

The authored structured reference.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

The original prose's source and provider lookup context.

## Returns

`"public"` \| `"private"` \| `"unavailable"`

The resolved visibility or unavailable if the target cannot be established.
