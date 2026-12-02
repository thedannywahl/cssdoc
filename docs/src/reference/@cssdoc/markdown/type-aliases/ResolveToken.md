# Type Alias: ResolveToken

```ts
type ResolveToken = (name) =>
  | {
  syntax?: string;
  value?: string;
}
  | undefined;
```

Defined in: [emitters/markdown/src/render.ts:51](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L51)

Resolve a consumed custom property to its type/value for the "Tokens consumed" table. Supplied by the
caller; when absent, tokens are listed
without type/value columns.

## Parameters

### name

`string`

## Returns

### Type Literal

```ts
{
  syntax?: string;
  value?: string;
}
```

#### syntax?

```ts
syntax?: string;
```

Token syntax, when known.

#### value?

```ts
value?: string;
```

Token value, when known.

***

`undefined`
