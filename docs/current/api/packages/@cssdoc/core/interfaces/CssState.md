# Interface: CssState

Defined in: [packages/core/src/model.ts:180](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L180)

A component state — from `:state()`, a native pseudo-class, a state class, or an attribute (`@cssstate`).

## Extends

- `CssDescribedSurface`

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:189](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L189)

Prose from a `@cssstate` doc tag, when authored.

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

### kind

```ts
kind: CssStateKind;
```

Defined in: [packages/core/src/model.ts:187](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L187)

How the state is expressed in CSS.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:185](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L185)

The state's derived name without its punctuation, e.g. `open`, `selected`, `disabled`, or
`aria-sort="ascending"` for an attribute state.

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:191](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L191)

The full bracketed selector for an `attribute` state, e.g. `[aria-sort="ascending"]`.
