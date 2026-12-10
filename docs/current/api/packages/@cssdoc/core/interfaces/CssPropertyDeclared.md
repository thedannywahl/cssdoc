# Interface: CssPropertyDeclared

Defined in: [packages/core/src/model.ts:215](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L215)

A custom property the component declares with an at-rule or documents with `@property`.

## Extends

- `CssDescribedSurface`

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:231](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L231)

Prose from a `@property` doc tag, when authored.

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

### inherits?

```ts
inherits?: boolean;
```

Defined in: [packages/core/src/model.ts:223](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L223)

The `@property` `inherits` flag, when declared.

***

### inheritsSource?

```ts
inheritsSource?: "css" | "authored";
```

Defined in: [packages/core/src/model.ts:225](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L225)

Whether `inherits` came from the CSS registration or authored documentation.

***

### initialValue?

```ts
initialValue?: string;
```

Defined in: [packages/core/src/model.ts:227](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L227)

The registered CSS `initial-value` or authored `{@initial}` value, when known.

***

### initialValueSource?

```ts
initialValueSource?: "css" | "authored";
```

Defined in: [packages/core/src/model.ts:229](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L229)

Whether `initialValue` came from the CSS registration or authored metadata.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:217](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L217)

The custom-property name, e.g. `--value`.

***

### syntax?

```ts
syntax?: string;
```

Defined in: [packages/core/src/model.ts:219](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L219)

The `@property` `syntax` descriptor, e.g. `<number>`, when known.

***

### syntaxSource?

```ts
syntaxSource?: "css" | "authored";
```

Defined in: [packages/core/src/model.ts:221](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L221)

Whether `syntax` came from the CSS registration or authored documentation.
