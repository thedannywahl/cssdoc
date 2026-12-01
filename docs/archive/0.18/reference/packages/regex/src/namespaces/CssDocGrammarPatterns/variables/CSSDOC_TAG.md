# Variable: CSSDOC\_TAG

```ts
const CSSDOC_TAG: Regex<"@(?<tag>[\\w-]+)(?:\\s+(?<arg>\\S+))?", {
  flags: "u";
  names: {
     arg?: string;
     tag: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/css-doc-grammar.ts:128](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/css-doc-grammar.ts#L128)

CssDoc Tag from grammar.
Doc-comment tag with optional argument.
Pattern: `@` followed by tag name and optional argument.

Example tags: `@component`, `@modifier`, `@part`, `@example`, etc.

## Example

```ts
CSSDOC_TAG.exec("@component")?.groups?.tag // "component"
CSSDOC_TAG.exec("@modifier active")?.groups // { tag: "modifier", arg: "active" }
```
