# Type Alias: SelectorKey

```ts
type SelectorKey = 
  | {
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

Defined in: [packages/core/src/selector-normalization.ts:106](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/selector-normalization.ts#L106)

Represents a valid, invalid, or unsupported normalized selector key.
