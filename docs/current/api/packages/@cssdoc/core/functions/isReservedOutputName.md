# Function: isReservedOutputName()

```ts
function isReservedOutputName(segment): boolean;
```

Defined in: [packages/core/src/reference.ts:109](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L109)

Whether a file or directory segment uses a Windows-reserved device name.

## Parameters

### segment

`string`

File or directory name, including any extension.

## Returns

`boolean`

Whether Windows reserves the segment.
