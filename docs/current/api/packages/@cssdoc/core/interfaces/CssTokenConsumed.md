# Interface: CssTokenConsumed

Defined in: [packages/core/src/model.ts:396](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L396)

A design token the component consumes via `var(--*)`. The set is derived from the CSS; an authored
`@token` tag can annotate a consumed token with prose but can't add one. Type and resolved value are
not modeled here — an emitter resolves them via its own token source (e.g. a `resolveToken` hook).

## Extends

- `CssDescribedSurface`

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:400](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L400)

Prose from an `@token` doc tag, when authored for a consumed token.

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

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:398](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L398)

The custom-property name, e.g. `--color-primary`.
