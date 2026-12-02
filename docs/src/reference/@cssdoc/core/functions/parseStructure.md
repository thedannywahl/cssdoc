# Function: parseStructure()

```ts
function parseStructure(
   raw,
   parse?,
   ownerRecordName?
): StructureNode[];
```

Defined in: [packages/core/src/grammar.ts:1350](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L1350)

Parse a structure body into nodes; return an empty array without a parser or for malformed input.

## Parameters

### raw

`string`

### parse?

[`CssParse`](../type-aliases/CssParse.md)

### ownerRecordName?

`string`

## Returns

[`StructureNode`](../interfaces/StructureNode.md)[]
