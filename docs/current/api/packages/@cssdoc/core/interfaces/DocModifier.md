# Interface: DocModifier

Defined in: [packages/core/src/grammar/model.ts:37](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L37)

The prose and scoped metadata contributed by a `@modifier` tag.

## Properties

### aliasCanonical?

```ts
aliasCanonical?: string;
```

Defined in: [packages/core/src/grammar/model.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L51)

The canonical modifier from `{@alias ...}`, without its leading selector punctuation.

***

### aliasTarget?

```ts
aliasTarget?: string;
```

Defined in: [packages/core/src/grammar/model.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L53)

Original selector supplied in alias metadata.

***

### deprecatedCanonical?

```ts
deprecatedCanonical?: string;
```

Defined in: [packages/core/src/grammar/model.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L47)

The canonical modifier from `{@replacement ...}`, without its leading selector punctuation.

***

### deprecatedFlag?

```ts
deprecatedFlag?: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L43)

Set when the modifier carries `{@deprecated}`.

***

### deprecatedTarget?

```ts
deprecatedTarget?: string;
```

Defined in: [packages/core/src/grammar/model.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L49)

Original selector supplied in `{@replacement}`.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/grammar/model.ts:39](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L39)

Authored descriptive prose, when supplied.

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L57)

Set from `{@global}` metadata when the modifier applies to any record.

***

### headerMetadata?

```ts
headerMetadata?: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L41)

Whether metadata came from a structured header.

***

### interaction?

```ts
interaction?: boolean;
```

Defined in: [packages/core/src/grammar/model.ts:55](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/model.ts#L55)

Set from `{@interaction}` metadata for a JS-toggled modifier.
