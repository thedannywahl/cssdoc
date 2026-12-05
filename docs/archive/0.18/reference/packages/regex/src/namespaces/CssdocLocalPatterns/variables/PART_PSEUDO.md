# Variable: PART\_PSEUDO

```ts
const PART_PSEUDO: Regex<"::part\\((?<name>[A-Za-z_][\\w-]*)\\)", {
  flags: "u";
  names: {
     name: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/cssdoc-local.ts:348](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/cssdoc-local.ts#L348)

Shadow DOM Part Pseudo-Element Pattern
Matches `::part(name)` pseudo-element for named slots in shadow DOM.
Used to extract part name from pseudo-element.

## Example

```ts
PART_PSEUDO.exec("::part(icon)")?.groups?.name // "icon"
```
