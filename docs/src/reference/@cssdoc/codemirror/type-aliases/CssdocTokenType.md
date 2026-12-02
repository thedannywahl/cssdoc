# Type Alias: CssdocTokenType

```ts
type CssdocTokenType =
  | "tag"
  | "modifier"
  | "part"
  | "property"
  | "link"
  | "punct"
  | "ref"
  | "record"
  | "keyword"
  | "rule";
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:58](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/codemirror/src/index.ts#L58)

Semantic token kind a doc-comment span maps to. Each becomes a `cm-cssdoc-<kind>` class.
