# Interface: CssFunction

Defined in: [packages/core/src/model.ts:152](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L152)

A CSS custom function (`@function --name`) the stylesheet defines.

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:160](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L160)

Prose from a `@function` doc tag, when authored.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:154](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L154)

The function name, e.g. `--negate`.

***

### parameters

```ts
parameters: string[];
```

Defined in: [packages/core/src/model.ts:156](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L156)

The declared parameters, e.g. `["--value"]`, when derivable from the `@function` at-rule.

***

### result?

```ts
result?: string;
```

Defined in: [packages/core/src/model.ts:158](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L158)

The `result` descriptor/type, when declared.
