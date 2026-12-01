# Variable: PSEUDO\_ELEMENT

```ts
const PSEUDO_ELEMENT: Regex<":?:(?<name>[\\w-]+)", {
  flags: "u";
  names: {
     name: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/cssdoc-local.ts:157](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/cssdoc-local.ts#L157)

Pseudo-Element Pattern
Matches pseudo-elements like `::before`, `::after`
Used for pseudo-element extraction and tracking.

## Example

```ts
PSEUDO_ELEMENT.exec("::before")?.groups?.name // "before"
PSEUDO_ELEMENT.exec("::after")?.groups?.name // "after"
```
