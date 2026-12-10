# Function: isCssDocComment()

```ts
function isCssDocComment(node, source): boolean;
```

Defined in: [packages/core/src/parse.ts:648](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/parse.ts#L648)

A cssdoc record is opened only by a JSDoc-style doc comment (its opener is `/**`) — never a plain
block comment. PostCSS doesn't distinguish the two, so an ordinary comment that merely mentions
`@component` (a TODO, a banner) would otherwise mint a phantom, summary-less record. We check the raw
source at the comment's offset for the `/**` opener, falling back to the leftover `*` that a `/**`
leaves at the start of the comment body when no offset is available.

## Parameters

### node

`Comment_`

The PostCSS comment.

### source

`string`

The original stylesheet.

## Returns

`boolean`

Whether the comment has a doc-comment opener.
