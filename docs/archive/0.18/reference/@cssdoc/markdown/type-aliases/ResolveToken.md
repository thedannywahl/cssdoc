# Type Alias: ResolveToken

```ts
type ResolveToken = (name) => 
  | {
  syntax?: string;
  value?: string;
}
  | undefined;
```

Defined in: [emitters/markdown/src/render.ts:23](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L23)

Resolve a consumed custom property to its type/value for the "Tokens consumed" table. Supplied by the
caller; when absent, tokens are listed
without type/value columns.

## Parameters

### name

`string`

## Returns

  \| \{
  `syntax?`: `string`;
  `value?`: `string`;
\}
  \| `undefined`
