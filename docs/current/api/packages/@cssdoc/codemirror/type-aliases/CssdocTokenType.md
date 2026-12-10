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
  | "rule"
  | "markdown"
  | "markdown-emphasis"
  | "markdown-strong"
  | "markdown-heading"
  | "markdown-link";
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/codemirror/src/index.ts#L38)

Semantic token kind a doc-comment span maps to. Each becomes a `cm-cssdoc-<kind>` class.
