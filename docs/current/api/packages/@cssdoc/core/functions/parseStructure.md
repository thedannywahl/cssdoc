# Function: parseStructure()

```ts
function parseStructure(
   raw, 
   parse?, 
   ownerRecordName?
): StructureNode[];
```

Defined in: [packages/core/src/grammar/structure.ts:315](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/structure.ts#L315)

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
