# Interface: CssTokenConsumed

Defined in: [packages/core/src/model.ts:294](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L294)

A design token the component consumes via `var(--*)`. The set is derived from the CSS; an authored
`@tokens` tag annotates one with prose (and may add a token not literally found via `var()`). Type and
resolved value are not modeled here — an emitter resolves them via its own token source (e.g. a
`resolveToken` hook).

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:298](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L298)

Prose from an `@tokens` doc tag, when authored.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:296](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L296)

The custom-property name, e.g. `--color-primary`.
