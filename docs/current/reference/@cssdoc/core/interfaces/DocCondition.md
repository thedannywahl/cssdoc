# Interface: DocCondition

Defined in: [packages/core/src/grammar.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L183)

An authored conditional-support tag (`@container`/`@supports`/`@media`/`@responsive`).

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/grammar.ts:189](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L189)

Authored descriptive prose, when supplied.

***

### query

```ts
query: string;
```

Defined in: [packages/core/src/grammar.ts:187](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L187)

The authored condition query.

***

### type

```ts
type: "container" | "supports" | "media";
```

Defined in: [packages/core/src/grammar.ts:185](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L185)

Condition kind; responsive tags are represented as media conditions.
