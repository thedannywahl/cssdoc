# Variable: CSSDOC\_TAG\_ARG

```ts
const CSSDOC_TAG_ARG: Regex<"(?<arg>\\S+)", {
  flags: "u";
  names: {
     arg: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-doc-grammar.ts:140](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-doc-grammar.ts#L140)

CssDoc Tag Argument from grammar.
Argument to a tag (record reference, modifier reference, etc.).

## Example

```ts
CSSDOC_TAG_ARG.exec("button.primary")?.groups?.arg // "button.primary"
```
