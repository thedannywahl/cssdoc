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

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:13](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/codemirror/src/index.ts#L13)

Semantic token kind, styled with a `cm-grammarkdown-<kind>` class.
