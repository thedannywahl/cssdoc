# Variable: CSS\_NUMBER

```ts
const CSS_NUMBER: Regex<"(?<number>(?<integer>\\d+)(?:\\.(?<decimal>\\d+))?)", {
  names: {
     decimal?: string;
     integer: string;
     number: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-spec.ts:62](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-spec.ts#L62)

CSS number from W3C formal grammar.
Integer or decimal number.
Pattern: `{num}` → `\d+(?:\.\d+)?`

## Examples

```ts
const match = CSS_NUMBER.exec("42");
match?.groups?.number // "42"
match?.groups?.decimal // undefined
```

```ts
const match = CSS_NUMBER.exec("3.14");
match?.groups?.number // "3.14"
match?.groups?.integer // "3"
match?.groups?.decimal // "14"
```
