# Class: CssDocTagDefinition

Defined in: [packages/core/src/configuration.ts:57](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L57)

One tag in the vocabulary: its name, kind, and how it may be used.

## Constructors

### Constructor

```ts
new CssDocTagDefinition(options): CssDocTagDefinition;
```

Defined in: [packages/core/src/configuration.ts:70](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L70)

#### Parameters

##### options

[`CssDocTagDefinitionOptions`](../interfaces/CssDocTagDefinitionOptions.md)

#### Returns

`CssDocTagDefinition`

## Properties

### aliasFor?

```ts
readonly aliasFor?: string;
```

Defined in: [packages/core/src/configuration.ts:66](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L66)

The canonical tag name (without `@`) this aliases, if any; otherwise its own name.

***

### allowMultiple

```ts
readonly allowMultiple: boolean;
```

Defined in: [packages/core/src/configuration.ts:63](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L63)

***

### description?

```ts
readonly description?: string;
```

Defined in: [packages/core/src/configuration.ts:68](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L68)

A one-line description of the tag's purpose, surfaced in editor completions/hover.

***

### recordKind?

```ts
readonly recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/configuration.ts:64](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L64)

***

### syntaxKind

```ts
readonly syntaxKind: CssDocSyntaxKind;
```

Defined in: [packages/core/src/configuration.ts:62](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L62)

***

### tagName

```ts
readonly tagName: string;
```

Defined in: [packages/core/src/configuration.ts:59](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L59)

The normalized tag name, always with a leading `@` (e.g. `@modifier`).

***

### tagNameWithoutAt

```ts
readonly tagNameWithoutAt: string;
```

Defined in: [packages/core/src/configuration.ts:61](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L61)

The tag name without its leading `@` (e.g. `modifier`).

## Accessors

### canonicalName

#### Get Signature

```ts
get canonicalName(): string;
```

Defined in: [packages/core/src/configuration.ts:85](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L85)

The tag this definition resolves to when handled — its alias target, or itself.

##### Returns

`string`
