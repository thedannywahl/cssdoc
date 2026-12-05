# Variable: CSS\_KEYWORD

```ts
const CSS_KEYWORD: Regex<"(?<keyword>auto|inherit|initial|revert|unset)", {
  flags: "iu";
  names: {
     keyword: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-spec.ts:128](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-spec.ts#L128)

CSS keyword from W3C formal grammar.
Reserved keywords in CSS (all lowercase for matching).

## Example

```ts
CSS_KEYWORD.exec("auto")?.groups?.keyword // "auto"
CSS_KEYWORD.exec("inherit")?.groups?.keyword // "inherit"
```
