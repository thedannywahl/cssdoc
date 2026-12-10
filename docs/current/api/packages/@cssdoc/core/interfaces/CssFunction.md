# Interface: CssFunction

Defined in: [packages/core/src/model.ts:235](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L235)

A CSS custom function (`@function --name`) the stylesheet defines.

## Extends

- `CssDescribedSurface`

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:243](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L243)

Prose from a `@function` doc tag, when authored.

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

Defined in: [packages/core/src/model.ts:237](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L237)

The function name, e.g. `--negate`.

***

### parameters

```ts
parameters: string[];
```

Defined in: [packages/core/src/model.ts:239](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L239)

The declared parameters, e.g. `["--value"]`, when derivable from the `@function` at-rule.

***

### result?

```ts
result?: string;
```

Defined in: [packages/core/src/model.ts:241](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L241)

The `result` descriptor/type, when declared.
