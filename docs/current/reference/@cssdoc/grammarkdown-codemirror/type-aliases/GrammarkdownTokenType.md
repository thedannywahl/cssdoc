# Type Alias: GrammarkdownTokenType

```ts
type GrammarkdownTokenType =
  | "comment"
  | "prose"
  | "directive"
  | "production"
  | "parameter"
  | "operator"
  | "terminal"
  | "character-class"
  | "codepoint"
  | "keyword"
  | "nonterminal"
  | "punct";
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:14](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/grammarkdown/codemirror/src/index.ts#L14)

Semantic token kind, styled with a `cm-grammarkdown-<kind>` class.
