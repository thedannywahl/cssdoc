# Interface: CssPart

Defined in: [packages/core/src/model.ts:80](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L80)

A sub-element ("part") of a component — a scoped child class like `.item` or `.tip`.

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:89](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L89)

Prose from a `@part` doc tag, when authored.

***

### modifiers?

```ts
modifiers?: CssModifier[];
```

Defined in: [packages/core/src/model.ts:91](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L91)

The part's own modifiers, e.g. `.block__element--active` on a BEM element. Present when non-empty.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:82](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L82)

The part's derived name without leading punctuation, e.g. `item` or `data-layout`.

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:87](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L87)

The original CSS selector when the part isn't a plain class, e.g. `[data-layout="x"]`, `#foo`,
`:host`. Absent for class parts (the selector is `.${name}`).
