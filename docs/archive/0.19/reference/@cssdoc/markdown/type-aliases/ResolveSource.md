# Type Alias: ResolveSource

```ts
type ResolveSource = (entry) =>
  | {
  href: string;
  label?: string;
}
  | undefined;
```

Defined in: [emitters/markdown/src/render.ts:41](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L41)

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
