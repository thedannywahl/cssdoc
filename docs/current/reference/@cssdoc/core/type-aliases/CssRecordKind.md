# Type Alias: CssRecordKind

```ts
type CssRecordKind = "component" | "utility" | "declaration";
```

Defined in: [packages/core/src/model.ts:214](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L214)

What kind of CSS surface a record documents. `component` is a component or general selector-based
surface; `utility` is a single-purpose class family; `declaration`
describes custom-property or custom-function declarations. The record-opening tag chooses it;
`@name` is an alias for `@component`.
