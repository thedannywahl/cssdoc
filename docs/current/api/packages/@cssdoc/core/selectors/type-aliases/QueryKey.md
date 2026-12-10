# Type Alias: QueryKey

```ts
type QueryKey = 
  | {
  key: string;
  numericKey: string;
  opaque: boolean;
  status: "valid";
}
  | {
  status: "invalid";
}
  | {
  status: "unsupported";
};
```

Defined in: [packages/core/src/query-normalization.ts:327](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/query-normalization.ts#L327)

Represents a normalized query key and whether it contains opaque syntax.
