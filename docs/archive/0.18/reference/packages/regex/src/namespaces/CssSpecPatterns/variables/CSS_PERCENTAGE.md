# Variable: CSS\_PERCENTAGE

```ts
const CSS_PERCENTAGE: Regex<"(?<value>\\d+(?:\\.\\d+)?)%", {
  names: {
     value: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-spec.ts:74](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-spec.ts#L74)

CSS percentage from W3C formal grammar.
Number followed by percent sign.

## Example

```ts
CSS_PERCENTAGE.exec("50%")?.groups?.value // "50"
```
