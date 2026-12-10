# Type Alias: NameCase

```ts
type NameCase = "pascalCase" | "camelCase" | "lowercase" | string & object;
```

Defined in: [packages/providers/src/types.ts:340](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L340)

A required name case: a built-in preset, or a custom regular-expression source string tested
against the class name. `(string & {})` keeps preset autocomplete while accepting any pattern.
