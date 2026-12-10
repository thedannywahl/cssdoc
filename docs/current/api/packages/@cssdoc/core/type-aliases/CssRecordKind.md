# Type Alias: CssRecordKind

```ts
type CssRecordKind = "component" | "utility" | "declaration";
```

Defined in: [packages/core/src/model.ts:288](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L288)

What kind of CSS surface a record documents. `component` is a component or general selector-based
surface; `utility` is a single-purpose class family; `declaration`
describes custom-property or custom-function declarations. The record-opening tag chooses it;
`@name` is an alias for `@component`.
