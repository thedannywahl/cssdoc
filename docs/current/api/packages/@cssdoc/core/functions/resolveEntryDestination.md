# Function: resolveEntryDestination()

```ts
function resolveEntryDestination(
   entry, 
   destinations, 
   origin?
): string;
```

Defined in: [packages/core/src/reference.ts:151](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L151)

Resolve a record's configured output slug, falling back to its name.

## Parameters

### entry

Record identity to match.

#### kind

[`CssRecordKind`](../type-aliases/CssRecordKind.md)

#### name

`string`

#### source?

\{
  `file?`: `string`;
\}

#### source.file?

`string`

### destinations

`Readonly`\<`Record`\<`string`, `string`\>\> \| `undefined`

Authored reference-to-slug mappings, checked in insertion order.

### origin?

Provider identity when the record belongs to a provider rather than the workspace.

#### providerId?

`string`

## Returns

`string`

The first matching destination or the record name.
