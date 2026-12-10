# Variable: CSS\_SUBSTITUTION\_FUNCTION

```ts
const CSS_SUBSTITUTION_FUNCTION: RegExp;
```

Defined in: [packages/regex/src/definitions/tier-1-css.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/definitions/tier-1-css.ts#L68)

A runtime substitution function at a CSS identifier boundary. It matches the name as written, so
decode CSS escapes first to catch names like `\76 ar(`.
