# Type Alias: SupportsKey

```ts
type SupportsKey = 
  | {
  caseFoldedKey: string;
  key: string;
  status: "valid";
}
  | {
  status: "invalid";
}
  | {
  status: "unsupported";
};
```

Defined in: [packages/core/src/query-normalization.ts:137](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/query-normalization.ts#L137)

Represents normalized supports syntax and its case-folded form.
