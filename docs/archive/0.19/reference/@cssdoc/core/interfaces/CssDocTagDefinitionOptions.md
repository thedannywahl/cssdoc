# Interface: CssDocTagDefinitionOptions

Defined in: [packages/core/src/configuration.ts:34](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L34)

Options for constructing a [CssDocTagDefinition](../classes/CssDocTagDefinition.md).

## Properties

### aliasFor?

```ts
aliasFor?: string;
```

Defined in: [packages/core/src/configuration.ts:44](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L44)

The canonical tag (without `@`) this tag is an alias of, e.g. `@csspart` aliases `part`.

***

### allowMultiple?

```ts
allowMultiple?: boolean;
```

Defined in: [packages/core/src/configuration.ts:40](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L40)

Whether the tag may appear more than once in a comment (defaults to `false`).

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/configuration.ts:46](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L46)

A one-line description of the tag's purpose, surfaced in editor completions/hover.

***

### recordKind?

```ts
recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/configuration.ts:42](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L42)

For `record` tags, the [CssRecordKind](../type-aliases/CssRecordKind.md) the tag selects.

***

### syntaxKind

```ts
syntaxKind: CssDocSyntaxKind;
```

Defined in: [packages/core/src/configuration.ts:38](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L38)

The tag's syntactic kind.

***

### tagName

```ts
tagName: string;
```

Defined in: [packages/core/src/configuration.ts:36](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L36)

The tag name, with or without a leading `@` (e.g. `@modifier` or `modifier`).
