# Function: completeDirectiveTags()

```ts
function completeDirectiveTags(
   source, 
   offset, 
   configuration
): 
  | DirectiveTagCompletion
  | undefined;
```

Defined in: [packages/providers/src/directives.ts:146](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L146)

Find applicable tag completions inside a CSS directive, including an unfinished comment.

## Parameters

### source

`string`

CSS text, or a character-preserving projection of embedded CSS.

### offset

`number`

Cursor offset in the supplied text.

### configuration

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

Effective tag vocabulary.

## Returns

  \| [`DirectiveTagCompletion`](../interfaces/DirectiveTagCompletion.md)
  \| `undefined`

Completion context, or undefined outside a scoped directive.
