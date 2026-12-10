# Interface: DocCondition

Defined in: [packages/core/src/grammar/model.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L72)

An authored conditional-support tag (`@container`/`@supports`/`@media`).

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/grammar/model.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L78)

Authored descriptive prose, when supplied.

***

### query

```ts
query: string;
```

Defined in: [packages/core/src/grammar/model.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L76)

The authored condition query.

***

### type

```ts
type: "media" | "supports" | "container";
```

Defined in: [packages/core/src/grammar/model.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L74)

Condition kind; responsive tags are represented as media conditions.
