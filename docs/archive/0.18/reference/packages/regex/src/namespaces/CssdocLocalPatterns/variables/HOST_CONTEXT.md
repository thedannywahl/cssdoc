# Variable: HOST\_CONTEXT

```ts
const HOST_CONTEXT: Regex<":host-context\\((?<selector>[^)]+)\\)", {
  flags: "u";
  names: {
     selector: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/cssdoc-local.ts:374](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/cssdoc-local.ts#L374)

Host Context Pseudo-Class Pattern
Matches `:host-context(selector)` for scoped host styling.
Used to extract ancestor context selector.

## Example

```ts
HOST_CONTEXT.exec(":host-context(.dark-mode)")?.groups?.selector // ".dark-mode"
```
