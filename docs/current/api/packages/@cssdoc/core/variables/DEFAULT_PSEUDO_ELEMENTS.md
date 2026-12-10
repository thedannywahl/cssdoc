# Variable: DEFAULT\_PSEUDO\_ELEMENTS

```ts
const DEFAULT_PSEUDO_ELEMENTS: readonly string[];
```

Defined in: [packages/core/src/modifier.ts:183](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/modifier.ts#L183)

The native pseudo-elements cssdoc documents by default when a component styles them. A curated set of
the standard ones — vendor/experimental pseudo-elements (`::-webkit-*`) are left out so incidental
rules don't become documented API. `::part()`/`::slotted()` are handled separately (shadow parts).
