# Function: buildInjectionGrammar()

```ts
function buildInjectionGrammar(): InjectionGrammar;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:114](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L114)

Build the cssdoc injection grammar from the canonical `@cssdoc/spec` vocabulary. The argument-bearing
tags (`@modifier`, `@part`/`@slot`, `@cssproperty`) get their own rules that also colour the token
that follows; the inline tags open a `{@link …}` rule; every other tag is a bare keyword.

## Returns

[`InjectionGrammar`](../interfaces/InjectionGrammar.md)
