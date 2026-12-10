# Type Alias: ResolveToken

```ts
type ResolveToken = (name) => 
  | {
  syntax?: string;
  value?: string;
}
  | undefined;
```

Defined in: [emitters/markdown/src/tokens.ts:8](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/tokens.ts#L8)

Resolves a consumed custom property to its type and value.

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
