# Function: fencedProseRanges()

```ts
function fencedProseRanges(text): object[];
```

Defined in: [packages/core/src/inline.ts:100](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L100)

Find fenced code lines in framing-free prose, including an incomplete fence.

## Parameters

### text

`string`

Authored prose.

## Returns

`object`[]

Half-open UTF-16 ranges relative to the prose.
