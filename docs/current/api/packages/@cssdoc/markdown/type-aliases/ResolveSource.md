# Type Alias: ResolveSource

```ts
type ResolveSource = (entry) => 
  | {
  href: string;
  label?: string;
}
  | undefined;
```

Defined in: [emitters/markdown/src/render.ts:55](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L55)

Resolve a record to a source link (file/line), for the "Source" line. Supplied by the caller.

## Parameters

### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

## Returns

### Type Literal

```ts
{
  href: string;
  label?: string;
}
```

#### href

```ts
href: string;
```

Link to the source.

#### label?

```ts
label?: string;
```

Link text; defaults to `source`.

***

`undefined`
