# Function: escapedInlineOpenerRanges()

```ts
function escapedInlineOpenerRanges(
   text, 
   mode, 
   configuration?
): object[];
```

Defined in: [packages/core/src/full-grammar.ts:136](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L136)

Find odd backslash runs that escape inline openers outside protected code.

## Parameters

### text

`string`

Framing-free authored prose.

### mode

`"plain"` \| `"markdown"`

Effective prose mode.

### configuration?

[`CssDocConfiguration`](../../classes/CssDocConfiguration.md) = `...`

Active inline-tag vocabulary.

## Returns

`object`[]

Half-open ranges covering the backslash runs, in source order.
