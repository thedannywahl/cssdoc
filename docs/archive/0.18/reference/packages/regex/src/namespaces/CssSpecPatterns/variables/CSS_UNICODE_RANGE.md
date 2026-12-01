# Variable: CSS\_UNICODE\_RANGE

```ts
const CSS_UNICODE_RANGE: Regex<"u\\+(?<start>[0-9a-fA-F?]{1,6})(?:-(?<range>[0-9a-fA-F]{1,6}))?", {
  names: {
     range?: string;
     start: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-spec.ts:142](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-spec.ts#L142)

CSS Unicode range from W3C formal grammar.
Pattern: `u+` followed by 1-6 hex digits, optional range with `?` or `-`.

## Example

```ts
CSS_UNICODE_RANGE.exec("u+26")?.groups?.start // "26"
CSS_UNICODE_RANGE.exec("u+0-7F")?.groups?.start // "0"
CSS_UNICODE_RANGE.exec("u+0025-00FF")?.groups?.range // "00FF"
```
