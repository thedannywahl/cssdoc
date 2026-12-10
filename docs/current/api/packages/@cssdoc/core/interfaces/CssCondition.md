# Interface: CssCondition

Defined in: [packages/core/src/model.ts:263](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L263)

A conditional-support block the component's rules sit under.

## Extends

- `CssDescribedSurface`

## Properties

### containerName?

```ts
containerName?: string;
```

Defined in: [packages/core/src/model.ts:269](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L269)

A container name, for `@container` blocks that target a named container.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:271](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L271)

Prose from a `@container`/`@supports`/`@media` doc tag, when authored.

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

### query

```ts
query: string;
```

Defined in: [packages/core/src/model.ts:267](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L267)

The condition text, e.g. `(min-width: 40rem)` or `(display: grid)`.

***

### type

```ts
type: "media" | "supports" | "container";
```

Defined in: [packages/core/src/model.ts:265](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L265)

Which at-rule expressed the condition.
