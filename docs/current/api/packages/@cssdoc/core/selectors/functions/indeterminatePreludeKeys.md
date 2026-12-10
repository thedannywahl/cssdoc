# Function: indeterminatePreludeKeys()

```ts
function indeterminatePreludeKeys(
   candidate, 
   subject, 
   kind
): boolean;
```

Defined in: [packages/core/src/query-normalization.ts:573](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/query-normalization.ts#L573)

Whether different canonical preludes may still refer to the same CSS condition.

## Parameters

### candidate

  \| \{
  `key`: `string`;
  `status`: `"valid"`;
\}
  \| \{
  `caseFoldedKey`: `string`;
  `key`: `string`;
  `status`: `"valid"`;
\}
  \| \{
  `key`: `string`;
  `numericKey`: `string`;
  `opaque`: `boolean`;
  `status`: `"valid"`;
\}

### subject

  \| \{
  `key`: `string`;
  `status`: `"valid"`;
\}
  \| \{
  `caseFoldedKey`: `string`;
  `key`: `string`;
  `status`: `"valid"`;
\}
  \| \{
  `key`: `string`;
  `numericKey`: `string`;
  `opaque`: `boolean`;
  `status`: `"valid"`;
\}

### kind

`"media"` \| `"supports"` \| `"container"` \| `undefined`

## Returns

`boolean`
