# Variable: CUSTOM\_STATE

```ts
const CUSTOM_STATE: Regex<":state\\((?<name>[A-Za-z_][\\w-]*)\\)", {
  flags: "u";
  names: {
     name: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/cssdoc-local.ts:387](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/cssdoc-local.ts#L387)

Custom State Pseudo-Class Pattern
Matches `:state(name)` for custom element state styling.
Used to extract custom state name.

## Example

```ts
CUSTOM_STATE.exec(":state(selected)")?.groups?.name // "selected"
```
