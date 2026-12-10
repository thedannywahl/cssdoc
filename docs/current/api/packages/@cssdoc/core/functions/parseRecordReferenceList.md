# Function: parseRecordReferenceList()

```ts
function parseRecordReferenceList(input): string[] | undefined;
```

Defined in: [packages/core/src/reference.ts:437](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L437)

Parse a comma-separated list of record references without resolving it.

## Parameters

### input

`string`

Authored record reference list.

## Returns

`string`[] \| `undefined`

Authored references, or undefined when framing or an identity is invalid.
