# Interface: CssPropertyDeclared

Defined in: [packages/core/src/model.ts:138](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L138)

A custom property the component declares (`@property`) or documents (`@cssproperty`).

## Properties

### defaultValue?

```ts
defaultValue?: string;
```

Defined in: [packages/core/src/model.ts:146](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L146)

The default value (`@property` `initial-value`, or an authored `@defaultValue`), when known.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:148](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L148)

Prose from a `@cssproperty` doc tag, when authored.

***

### inherits?

```ts
inherits?: boolean;
```

Defined in: [packages/core/src/model.ts:144](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L144)

The `@property` `inherits` flag, when declared.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:140](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L140)

The custom-property name, e.g. `--value`.

***

### syntax?

```ts
syntax?: string;
```

Defined in: [packages/core/src/model.ts:142](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L142)

The `@property` `syntax` descriptor, e.g. `<number>`, when known.
