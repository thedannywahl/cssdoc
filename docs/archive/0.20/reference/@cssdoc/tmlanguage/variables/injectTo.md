# Variable: injectTo

```ts
const injectTo: string[];
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:360](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L360)

The host scopes the injection layers onto. It fires only where `comment.block.css` (etc.) appears —
see [InjectionGrammar.injectionSelector](../interfaces/InjectionGrammar.md#injectionselector) — so listing the JS/HTML/Markdown/framework hosts is
safe: cssdoc lights up embedded CSS wherever another grammar embeds it, not just in `.css` files.
