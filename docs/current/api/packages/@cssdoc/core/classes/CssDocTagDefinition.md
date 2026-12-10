# Class: CssDocTagDefinition

Defined in: [packages/core/src/configuration.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L91)

One tag in the vocabulary: its name, kind, and how it may be used.

## Constructors

### Constructor

```ts
new CssDocTagDefinition(options): CssDocTagDefinition;
```

Defined in: [packages/core/src/configuration.ts:115](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L115)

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

Defined in: [packages/core/src/configuration.ts:103](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L103)

The canonical tag name (without `@`) this aliases, if any; otherwise its own name.

***

### allowMultiple

```ts
readonly allowMultiple: boolean;
```

Defined in: [packages/core/src/configuration.ts:99](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L99)

Whether the tag may appear multiple times in one comment.

***

### description?

```ts
readonly description?: string;
```

Defined in: [packages/core/src/configuration.ts:105](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L105)

A one-line description of the tag's purpose, surfaced in editor completions/hover.

***

### metadata?

```ts
readonly metadata?: CssDocInlineMetadataOptions;
```

Defined in: [packages/core/src/configuration.ts:107](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L107)

Header-metadata behavior for a custom inline tag, when configured.

***

### recordKind?

```ts
readonly recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/configuration.ts:101](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L101)

The kind selected by a record-opening tag, when specified.

***

### syntaxKind

```ts
readonly syntaxKind: CssDocSyntaxKind;
```

Defined in: [packages/core/src/configuration.ts:97](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L97)

The tag's syntactic kind, including `record` for record-opening tags.

***

### tagName

```ts
readonly tagName: string;
```

Defined in: [packages/core/src/configuration.ts:93](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L93)

The normalized tag name, always with a leading `@` (e.g. `@modifier`).

***

### tagNameWithoutAt

```ts
readonly tagNameWithoutAt: string;
```

Defined in: [packages/core/src/configuration.ts:95](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L95)

The tag name without its leading `@` (e.g. `modifier`).

## Accessors

### canonicalName

#### Get Signature

```ts
get canonicalName(): string;
```

Defined in: [packages/core/src/configuration.ts:131](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L131)

The tag this definition resolves to when handled — its alias target, or itself.

##### Returns

`string`
