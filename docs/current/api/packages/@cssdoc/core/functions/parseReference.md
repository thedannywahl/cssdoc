# Function: parseReference()

```ts
function parseReference(input): ReferenceParseResult;
```

Defined in: [packages/core/src/reference.ts:369](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L369)

Parse the shared record-reference shape, retaining member subjects for CSS-aware matching.

This checks reference framing and identity syntax, not the CSS grammar of a member subject.

## Parameters

### input

`string`

Authored reference target.

## Returns

[`ReferenceParseResult`](../type-aliases/ReferenceParseResult.md)

A structured reference or an explicit syntax error.
