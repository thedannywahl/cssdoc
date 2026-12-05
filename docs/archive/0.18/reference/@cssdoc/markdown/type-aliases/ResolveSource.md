# Type Alias: ResolveSource

```ts
type ResolveSource = (entry) => 
  | {
  href: string;
  label?: string;
}
  | undefined;
```

Defined in: [emitters/markdown/src/render.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L26)

Resolve a record to a source link (file/line), for the "Source" line. Supplied by the caller.

## Parameters

### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

## Returns

  \| \{
  `href`: `string`;
  `label?`: `string`;
\}
  \| `undefined`
