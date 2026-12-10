# Function: buildInjectionGrammar()

```ts
function buildInjectionGrammar(): InjectionGrammar;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:147](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L147)

Build the cssdoc injection grammar from the canonical `@cssdoc/spec` vocabulary. The argument-bearing
tags (`@modifier`, `@part`/`@slot`, `@property`) get their own rules that also colour the token
that follows; the inline tags open a `{@link …}` rule; every other tag is a bare keyword.

## Returns

[`InjectionGrammar`](../interfaces/InjectionGrammar.md)
