# Class: CssDocTagDefinition

Defined in: [packages/core/src/configuration.ts:57](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L57)

One tag in the vocabulary: its name, kind, and how it may be used.

## Constructors

### Constructor

```ts
new CssDocTagDefinition(options): CssDocTagDefinition;
```

Defined in: [packages/core/src/configuration.ts:79](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L79)

Normalize and validate a tag definition.

#### Parameters

##### options

[`CssDocTagDefinitionOptions`](../interfaces/CssDocTagDefinitionOptions.md)

The tag name and metadata.

#### Returns

`CssDocTagDefinition`

#### Throws

If the trimmed name is not a valid tag name.

## Properties

### aliasFor?

```ts
readonly aliasFor?: string;
```

Defined in: [packages/core/src/configuration.ts:69](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L69)

The canonical tag name (without `@`) this aliases, if any; otherwise its own name.

***

### allowMultiple

```ts
readonly allowMultiple: boolean;
```

Defined in: [packages/core/src/configuration.ts:65](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L65)

Whether the tag may appear multiple times in one comment.

***

### description?

```ts
readonly description?: string;
```

Defined in: [packages/core/src/configuration.ts:71](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L71)

A one-line description of the tag's purpose, surfaced in editor completions/hover.

***

### recordKind?

```ts
readonly recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/configuration.ts:67](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L67)

The kind selected by a record-opening tag, when specified.

***

### syntaxKind

```ts
readonly syntaxKind: CssDocSyntaxKind;
```

Defined in: [packages/core/src/configuration.ts:63](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L63)

The tag's syntactic kind, including `record` for record-opening tags.

***

### tagName

```ts
readonly tagName: string;
```

Defined in: [packages/core/src/configuration.ts:59](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L59)

The normalized tag name, always with a leading `@` (e.g. `@modifier`).

***

### tagNameWithoutAt

```ts
readonly tagNameWithoutAt: string;
```

Defined in: [packages/core/src/configuration.ts:61](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L61)

The tag name without its leading `@` (e.g. `modifier`).

## Accessors

### canonicalName

#### Get Signature

```ts
get canonicalName(): string;
```

Defined in: [packages/core/src/configuration.ts:94](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L94)

The tag this definition resolves to when handled — its alias target, or itself.

##### Returns

`string`
