# Interface: CssFunction

Defined in: [packages/core/src/model.ts:169](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L169)

A CSS custom function (`@function --name`) the stylesheet defines.

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:177](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L177)

Prose from a `@function` doc tag, when authored.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:171](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L171)

The function name, e.g. `--negate`.

***

### parameters

```ts
parameters: string[];
```

Defined in: [packages/core/src/model.ts:173](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L173)

The declared parameters, e.g. `["--value"]`, when derivable from the `@function` at-rule.

***

### result?

```ts
result?: string;
```

Defined in: [packages/core/src/model.ts:175](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L175)

The `result` descriptor/type, when declared.
