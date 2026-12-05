# Interface: CssCondition

Defined in: [packages/core/src/model.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L197)

A conditional-support block the component's rules sit under.

## Properties

### containerName?

```ts
containerName?: string;
```

Defined in: [packages/core/src/model.ts:203](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L203)

A container name, for `@container` blocks that target a named container.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:205](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L205)

Prose from a `@container`/`@supports`/`@media`/`@responsive` doc tag, when authored.

***

### query

```ts
query: string;
```

Defined in: [packages/core/src/model.ts:201](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L201)

The condition text, e.g. `(min-width: 40rem)` or `(display: grid)`.

***

### type

```ts
type: "container" | "supports" | "media";
```

Defined in: [packages/core/src/model.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L199)

Which at-rule expressed the condition.
