# Type Alias: CssRecordKind

```ts
type CssRecordKind = "component" | "utility" | "declaration" | "layout";
```

Defined in: [packages/core/src/model.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L197)

What kind of CSS surface a record documents. `component` is a component or general selector-based
surface; `utility` is a single-purpose class family; `layout` describes composition; `declaration`
describes custom-property or custom-function declarations. The record-opening tag chooses it;
`@rule` is a compatibility alias for `@component`, and `@name` is an alias for `component`.
