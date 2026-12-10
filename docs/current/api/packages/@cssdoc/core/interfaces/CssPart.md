# Interface: CssPart

Defined in: [packages/core/src/model.ts:157](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L157)

A sub-element ("part") of a component — a scoped child class like `.item` or `.tip`.

## Extends

- `CssDescribedSurface`

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:166](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L166)

Prose from a `@part` doc tag, when authored.

***

### inheritedDescription?

```ts
inheritedDescription?: CssInheritedDescription;
```

Defined in: [packages/core/src/model.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L72)

Origin and visibility of inherited description text.

#### Inherited from

`CssDescribedSurface.inheritedDescription`

***

### modifiers?

```ts
modifiers?: CssModifier[];
```

Defined in: [packages/core/src/model.ts:168](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L168)

The part's own modifiers, e.g. `.block__element--active` on a BEM element. Present when non-empty.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:159](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L159)

The part's derived name without leading punctuation, e.g. `item` or `data-layout`.

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:164](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L164)

The original CSS selector when the part isn't a plain class, e.g. `[data-layout="x"]`, `#foo`,
`:host`. Absent for class parts (the selector is `.${name}`).
