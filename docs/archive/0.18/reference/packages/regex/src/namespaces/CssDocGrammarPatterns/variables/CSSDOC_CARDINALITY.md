# Variable: CSSDOC\_CARDINALITY

```ts
const CSSDOC_CARDINALITY: Regex<"(?:(?<type>max|one-or-more-max)-(?<value>\\d+)|(?<keyword>optional|one-or-more|many))", {
  flags: "u";
  names: {
     keyword?: string;
     type?: string;
     value?: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-doc-grammar.ts:171](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-doc-grammar.ts#L171)

CssDoc Cardinality Keyword from grammar.
Cardinality modifiers for structure members.
Examples: `max-5`, `one-or-more`, `optional`, `many`

## Example

```ts
CSSDOC_CARDINALITY.exec("max-5")?.groups?.type // "max"
CSSDOC_CARDINALITY.exec("max-5")?.groups?.value // "5"
CSSDOC_CARDINALITY.exec("optional")?.groups?.keyword // "optional"
```
