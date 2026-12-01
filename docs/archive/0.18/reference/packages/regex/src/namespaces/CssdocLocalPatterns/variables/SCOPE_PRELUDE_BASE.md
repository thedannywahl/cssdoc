# Variable: SCOPE\_PRELUDE\_BASE

```ts
const SCOPE_PRELUDE_BASE: Regex<"\\(\\s*\\.(?<base>[A-Za-z_][\\w-]*)\\s*\\)", {
  flags: "u";
  names: {
     base: string;
  };
}>;
```

Defined in: [packages/regex/src/tiers/cssdoc-local.ts:182](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/regex/src/tiers/cssdoc-local.ts#L182)

Scope Prelude Base Pattern
Extracts bare class name from `@scope` prelude (e.g., `(.pfx-alert)`)
Used to determine scope ownership for `&`/`:scope` resolution.

## Example

```ts
SCOPE_PRELUDE_BASE.exec("(.button)")?.groups?.base // "button"
```
