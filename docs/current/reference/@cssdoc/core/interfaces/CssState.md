# Interface: CssState

Defined in: [packages/core/src/model.ts:120](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L120)

A component state — from `:state()`, a native pseudo-class, a state class, or an attribute (`@cssstate`).

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:129](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L129)

Prose from a `@cssstate` doc tag, when authored.

***

### kind

```ts
kind: CssStateKind;
```

Defined in: [packages/core/src/model.ts:127](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L127)

How the state is expressed in CSS.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:125](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L125)

The state's derived name without its punctuation, e.g. `open`, `selected`, `disabled`, or
`aria-sort="ascending"` for an attribute state.

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:131](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L131)

The full bracketed selector for an `attribute` state, e.g. `[aria-sort="ascending"]`.
