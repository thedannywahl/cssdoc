# Function: sourcePositionAt()

```ts
function sourcePositionAt(
   text, 
   offset, 
   base
): Position;
```

Defined in: [packages/index/src/authored.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/authored.ts#L78)

Map a UTF-16 source offset to its original position.

## Parameters

### text

`string`

Source-preserved text, including its original line endings.

### offset

`number`

Offset within the text.

### base

[`Position`](../interfaces/Position.md)

Original one-based position of the text.

## Returns

[`Position`](../interfaces/Position.md)

The position after accounting for LF, CRLF, and CR line endings.
