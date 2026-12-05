# Variable: DEFAULT\_STATE\_PSEUDO\_CLASSES

```ts
const DEFAULT_STATE_PSEUDO_CLASSES: readonly string[];
```

Defined in: [packages/core/src/modifier.ts:100](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L100)

The pseudo-classes cssdoc treats as component states by default — form and UI states a component
meaningfully declares. Ubiquitous interaction pseudos (`:hover`, `:focus`, `:active`) are omitted so
incidental rules don't become documented states; add them via `statePseudoClasses` if you want them.
