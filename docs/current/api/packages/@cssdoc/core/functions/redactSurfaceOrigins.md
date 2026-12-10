# Function: redactSurfaceOrigins()

```ts
function redactSurfaceOrigins(entry, isPublic): CssDocEntry;
```

Defined in: [packages/core/src/examples.ts:180](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L180)

Removes inherited surface provenance whose author cannot be established as public.

## Parameters

### entry

[`CssDocEntry`](../interfaces/CssDocEntry.md)

### isPublic

(`origin`) => `boolean`

## Returns

[`CssDocEntry`](../interfaces/CssDocEntry.md)
