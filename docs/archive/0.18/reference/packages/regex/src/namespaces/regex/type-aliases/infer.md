# Type Alias: infer\<src, flags\>

```ts
type infer<src, flags> = parse<src, flags> extends Regex<infer pattern> ? pattern : never;
```

Defined in: [node\_modules/.pnpm/arkregex@0.0.15/node\_modules/arkregex/out/regex.d.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/node_modules/.pnpm/arkregex@0.0.15/node_modules/arkregex/out/regex.d.ts#L35)

## Type Parameters

### src

`src` *extends* `string`

### flags

`flags` *extends* `Flags` = `""`
