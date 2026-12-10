# Function: linkedProseBody()

```ts
function linkedProseBody(
   entry, 
   text, 
   origin?
): 
  | DocCommentProse
  | undefined;
```

Defined in: [packages/index/src/render-reference.ts:37](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L37)

Finds a source body when matching prose has one unambiguous rendered interpretation.

## Parameters

### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

### text

`string` \| `undefined`

### origin?

  \| \{
  `file?`: `string`;
  `name`: `string`;
  `providerId?`: `string`;
\}
  \| `null`

#### Type Literal

\{
  `file?`: `string`;
  `name`: `string`;
  `providerId?`: `string`;
\}

##### file?

`string`

Optional source file of the source record.

##### name

`string`

Canonical name of the source record.

##### providerId?

`string`

Provider containing the source record, when it isn't in the workspace.

***

`null`

## Returns

  \| [`DocCommentProse`](../../core/interfaces/DocCommentProse.md)
  \| `undefined`
