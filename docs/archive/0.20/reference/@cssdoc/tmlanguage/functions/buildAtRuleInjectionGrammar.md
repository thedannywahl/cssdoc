# Function: buildAtRuleInjectionGrammar()

```ts
function buildAtRuleInjectionGrammar(): InjectionGrammar;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:292](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L292)

Build an injection grammar that highlights cssdoc record-reference at-rules in source CSS, for
examples like `@component top-nav (--desktop-nav) {}`.

## Returns

[`InjectionGrammar`](../interfaces/InjectionGrammar.md)
