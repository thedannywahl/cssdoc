# Function: highlightDirectives()

```ts
function highlightDirectives(source, splitScopes?): DirectiveHighlight[];
```

Defined in: [packages/providers/src/directives.ts:222](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L222)

Find directive syntax using the same recognition and reason boundary as diagnostics.

## Parameters

### source

`string`

CSS text or an individual CSS comment.

### splitScopes?

`boolean` = `false`

Highlight scoped tags separately from their rule names.

## Returns

[`DirectiveHighlight`](../interfaces/DirectiveHighlight.md)[]

Non-overlapping source-relative ranges in order.
