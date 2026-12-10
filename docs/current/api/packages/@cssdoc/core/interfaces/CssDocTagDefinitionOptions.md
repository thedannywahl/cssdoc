# Interface: CssDocTagDefinitionOptions

Defined in: [packages/core/src/configuration.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L67)

Options for constructing a [CssDocTagDefinition](../classes/CssDocTagDefinition.md).

## Properties

### aliasFor?

```ts
aliasFor?: string;
```

Defined in: [packages/core/src/configuration.ts:77](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L77)

The canonical tag (without `@`) this tag is an alias of, e.g. `@name` aliases `component`.

***

### allowMultiple?

```ts
allowMultiple?: boolean;
```

Defined in: [packages/core/src/configuration.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L73)

Whether the tag may appear more than once in a comment (defaults to `false`).

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/configuration.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L79)

A one-line description of the tag's purpose, surfaced in editor completions/hover.

***

### metadata?

```ts
metadata?: CssDocInlineMetadataOptions;
```

Defined in: [packages/core/src/configuration.ts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L81)

Optional header-metadata behavior for custom inline tags.

***

### recordKind?

```ts
recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/configuration.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L75)

For `record` tags, the [CssRecordKind](../type-aliases/CssRecordKind.md) the tag selects.

***

### syntaxKind

```ts
syntaxKind: CssDocSyntaxKind;
```

Defined in: [packages/core/src/configuration.ts:71](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L71)

The tag's syntactic kind.

***

### tagName

```ts
tagName: string;
```

Defined in: [packages/core/src/configuration.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L69)

The tag name, with or without a leading `@` (e.g. `@modifier` or `modifier`).
