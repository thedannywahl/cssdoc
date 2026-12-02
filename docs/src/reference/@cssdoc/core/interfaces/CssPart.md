# Interface: CssPart

Defined in: [packages/core/src/model.ts:97](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L97)

A sub-element ("part") of a component — a scoped child class like `.item` or `.tip`.

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:106](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L106)

Prose from a `@part` doc tag, when authored.

***

### modifiers?

```ts
modifiers?: CssModifier[];
```

Defined in: [packages/core/src/model.ts:108](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L108)

The part's own modifiers, e.g. `.block__element--active` on a BEM element. Present when non-empty.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:99](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L99)

The part's derived name without leading punctuation, e.g. `item` or `data-layout`.

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:104](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L104)

The original CSS selector when the part isn't a plain class, e.g. `[data-layout="x"]`, `#foo`,
`:host`. Absent for class parts (the selector is `.${name}`).
