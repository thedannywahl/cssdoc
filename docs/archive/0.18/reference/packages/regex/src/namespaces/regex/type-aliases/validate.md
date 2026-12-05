# Type Alias: validate\<src, flags\>

```ts
type validate<src, flags> = parse<src, flags> extends infer e ? e : src;
```

Defined in: [node\_modules/.pnpm/arkregex@0.0.15/node\_modules/arkregex/out/regex.d.ts:36](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/node_modules/.pnpm/arkregex@0.0.15/node_modules/arkregex/out/regex.d.ts#L36)

## Type Parameters

### src

`src` *extends* `string`

### flags

`flags` *extends* `Flags` = `""`
