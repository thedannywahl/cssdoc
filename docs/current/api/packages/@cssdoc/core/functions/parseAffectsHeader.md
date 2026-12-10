# Function: parseAffectsHeader()

```ts
function parseAffectsHeader(input): AffectsHeader | undefined;
```

Defined in: [packages/core/src/reference.ts:454](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L454)

Parse an effects header without resolving its source or targets.

## Parameters

### input

`string`

Text after `@affects`, excluding the prose divider.

## Returns

[`AffectsHeader`](../interfaces/AffectsHeader.md) \| `undefined`

The authored source and targets, or `undefined` for malformed framing.
