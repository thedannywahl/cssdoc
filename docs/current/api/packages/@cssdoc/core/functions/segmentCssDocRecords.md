# Function: segmentCssDocRecords()

```ts
function segmentCssDocRecords(root, boundary): CssDocRecordSegment[];
```

Defined in: [packages/core/src/record-segments.ts:20](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/record-segments.ts#L20)

Split a stylesheet at documentation boundaries, including boundaries inside at-rules.

## Parameters

### root

`Root_`

Parsed stylesheet.

### boundary

(`comment`) => `string` \| `undefined`

Returns a name for a record-opening comment.

## Returns

[`CssDocRecordSegment`](../interfaces/CssDocRecordSegment.md)[]

Source-ordered, independently owned record segments.
