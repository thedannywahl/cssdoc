# Type Alias: InheritanceResolution

```ts
type InheritanceResolution = 
  | {
  base?: ReferenceCandidate;
  status: "resolved";
}
  | {
  status: "missing" | "ambiguous" | "cycle" | "unavailable";
};
```

Defined in: [packages/index/src/inheritance.ts:12](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/inheritance.ts#L12)

Result of following a record's complete documentation inheritance chain.
