# Variable: CSSDOC\_MODIFIER\_SUFFIX

```ts
const CSSDOC_MODIFIER_SUFFIX: Regex<"(?<name>[\\w-]+(?:-\\*)?)", {
  flags: "u";
  names: {
     name: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-doc-grammar.ts:65](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-doc-grammar.ts#L65)

CssDoc Modifier Name - Suffix Form from grammar.
The default BEM-like suffix form: base class with `--` separator and modifier name.
Grammar rule: SuffixModifierName :: Identifier '--' Value

Example: `.button--primary`, `.button--size-lg`

## Examples

```ts
const match = CSSDOC_MODIFIER_SUFFIX.exec("primary");
match?.groups?.name // "primary"
```

```ts
const match = CSSDOC_MODIFIER_SUFFIX.exec("size-lg");
match?.groups?.name // "size-lg"
```
