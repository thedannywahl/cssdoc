# Interface: CssState

Defined in: [packages/core/src/model.ts:103](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L103)

A component state — from `:state()`, a native pseudo-class, a state class, or an attribute (`@cssstate`).

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:112](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L112)

Prose from a `@cssstate` doc tag, when authored.

***

### kind

```ts
kind: CssStateKind;
```

Defined in: [packages/core/src/model.ts:110](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L110)

How the state is expressed in CSS.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:108](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L108)

The state's derived name without its punctuation, e.g. `open`, `selected`, `disabled`, or
`aria-sort="ascending"` for an attribute state.

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:114](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L114)

The full bracketed selector for an `attribute` state, e.g. `[aria-sort="ascending"]`.
