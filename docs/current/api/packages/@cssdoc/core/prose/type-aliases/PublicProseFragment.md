# Type Alias: PublicProseFragment

```ts
type PublicProseFragment = 
  | {
  kind: "prose";
  text: string;
}
  | {
  kind: "literal";
  text: string;
};
```

Defined in: [packages/core/src/prose/links.ts:12](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/links.ts#L12)

One public prose fragment, with private-link labels distinguished from authored prose.
