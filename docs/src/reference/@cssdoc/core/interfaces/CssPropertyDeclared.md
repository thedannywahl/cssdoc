# Interface: CssPropertyDeclared

Defined in: [packages/core/src/model.ts:155](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L155)

A custom property the component declares (`@property`) or documents (`@cssproperty`).

## Properties

### defaultValue?

```ts
defaultValue?: string;
```

Defined in: [packages/core/src/model.ts:163](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L163)

The default value (`@property` `initial-value`, or an authored `@defaultValue`), when known.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:165](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L165)

Prose from a `@cssproperty` doc tag, when authored.

***

### inherits?

```ts
inherits?: boolean;
```

Defined in: [packages/core/src/model.ts:161](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L161)

The `@property` `inherits` flag, when declared.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:157](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L157)

The custom-property name, e.g. `--value`.

***

### syntax?

```ts
syntax?: string;
```

Defined in: [packages/core/src/model.ts:159](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L159)

The `@property` `syntax` descriptor, e.g. `<number>`, when known.
