# Function: replaceReferenceSource()

```ts
function replaceReferenceSource(
   lookup, 
   sourceKey, 
   index
): ReferenceLookup;
```

Defined in: [packages/index/src/reference.ts:77](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L77)

Replace one keyed workspace source with a live index.

Occurrence maps are keyed by the old records and cannot describe the replacement.

## Parameters

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Project and provider scopes.

### sourceKey

`string`

Unique key of the source to replace.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Live index for that source.

## Returns

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

A lookup containing the replacement.

## Throws

If the source key doesn't identify exactly one workspace source.
