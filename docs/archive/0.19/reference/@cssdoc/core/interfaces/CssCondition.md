# Interface: CssCondition

Defined in: [packages/core/src/model.ts:180](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L180)

A conditional-support block the component's rules sit under.

## Properties

### containerName?

```ts
containerName?: string;
```

Defined in: [packages/core/src/model.ts:186](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L186)

A container name, for `@container` blocks that target a named container.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:188](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L188)

Prose from a `@container`/`@supports`/`@media`/`@responsive` doc tag, when authored.

***

### query

```ts
query: string;
```

Defined in: [packages/core/src/model.ts:184](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L184)

The condition text, e.g. `(min-width: 40rem)` or `(display: grid)`.

***

### type

```ts
type: "container" | "supports" | "media";
```

Defined in: [packages/core/src/model.ts:182](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L182)

Which at-rule expressed the condition.
