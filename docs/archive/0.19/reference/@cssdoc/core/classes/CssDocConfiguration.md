# Class: CssDocConfiguration

Defined in: [packages/core/src/configuration.ts:114](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L114)

## Constructors

### Constructor

```ts
new CssDocConfiguration(): CssDocConfiguration;
```

Defined in: [packages/core/src/configuration.ts:122](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L122)

#### Returns

`CssDocConfiguration`

## Properties

### standardTagNames

```ts
readonly static standardTagNames: readonly string[] = CSSDOC_TAG_NAMES;
```

Defined in: [packages/core/src/configuration.ts:221](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L221)

The names (without `@`) of every standard tag — the canonical vocabulary from `@cssdoc/spec`.

## Accessors

### globalPrecedence

#### Get Signature

```ts
get globalPrecedence(): "base" | "global";
```

Defined in: [packages/core/src/configuration.ts:150](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L150)

Precedence when a base record and a `@global` record both define the same modifier name:
`"base"` (explicit modifiers win; default) or `"global"` (the global one wins).

##### Returns

`"base"` \| `"global"`

***

### inlineComments

#### Get Signature

```ts
get inlineComments(): InlineCommentMode;
```

Defined in: [packages/core/src/configuration.ts:137](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L137)

How inline `/* … */` comments combine with tag prose (defaults to `append`).

##### Returns

[`InlineCommentMode`](../type-aliases/InlineCommentMode.md)

***

### modifierConvention

#### Get Signature

```ts
get modifierConvention(): ModifierConvention;
```

Defined in: [packages/core/src/configuration.ts:127](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L127)

The resolved modifier convention this configuration parses with (defaults to BEM).

##### Returns

[`ModifierConvention`](../interfaces/ModifierConvention.md)

***

### supportedTagDefinitions

#### Get Signature

```ts
get supportedTagDefinitions(): readonly CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:165](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L165)

Only the tag definitions that are currently supported.

##### Returns

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

***

### tagDefinitions

#### Get Signature

```ts
get tagDefinitions(): readonly CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:160](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L160)

Every registered tag definition, in registration order.

##### Returns

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

## Methods

### addTagDefinition()

```ts
addTagDefinition(definition, supported?): void;
```

Defined in: [packages/core/src/configuration.ts:175](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L175)

Register a tag definition. Re-registering a tag name replaces the earlier definition.

#### Parameters

##### definition

[`CssDocTagDefinition`](CssDocTagDefinition.md)

The tag to add.

##### supported?

`boolean` = `true`

Whether it is supported (defaults to `true`).

#### Returns

`void`

***

### addTagDefinitions()

```ts
addTagDefinitions(definitions, supported?): void;
```

Defined in: [packages/core/src/configuration.ts:187](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L187)

Register several tag definitions.

#### Parameters

##### definitions

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

##### supported?

`boolean` = `true`

#### Returns

`void`

***

### isTagSupported()

```ts
isTagSupported(definition): boolean;
```

Defined in: [packages/core/src/configuration.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L197)

Whether a tag definition is supported.

#### Parameters

##### definition

[`CssDocTagDefinition`](CssDocTagDefinition.md)

#### Returns

`boolean`

***

### setGlobalPrecedence()

```ts
setGlobalPrecedence(mode): void;
```

Defined in: [packages/core/src/configuration.ts:155](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L155)

Set the global-modifier precedence (see [globalPrecedence](#globalprecedence)).

#### Parameters

##### mode

`"base"` \| `"global"`

#### Returns

`void`

***

### setInlineComments()

```ts
setInlineComments(mode): void;
```

Defined in: [packages/core/src/configuration.ts:142](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L142)

Set the inline-comment combine mode.

#### Parameters

##### mode

[`InlineCommentMode`](../type-aliases/InlineCommentMode.md)

#### Returns

`void`

***

### setModifierConvention()

```ts
setModifierConvention(input): void;
```

Defined in: [packages/core/src/configuration.ts:132](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L132)

Set the modifier convention from a preset name or a custom [ModifierConvention](../interfaces/ModifierConvention.md).

#### Parameters

##### input

[`ModifierConventionInput`](../type-aliases/ModifierConventionInput.md)

#### Returns

`void`

***

### setNoStandardTags()

```ts
setNoStandardTags(): void;
```

Defined in: [packages/core/src/configuration.ts:213](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L213)

Disable support for every standard tag (custom tags added later remain supported).

#### Returns

`void`

***

### setSupportForTag()

```ts
setSupportForTag(definition, supported): void;
```

Defined in: [packages/core/src/configuration.ts:202](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L202)

Enable or disable support for a tag.

#### Parameters

##### definition

[`CssDocTagDefinition`](CssDocTagDefinition.md)

##### supported

`boolean`

#### Returns

`void`

***

### setSupportForTags()

```ts
setSupportForTags(definitions, supported): void;
```

Defined in: [packages/core/src/configuration.ts:208](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L208)

Enable or disable support for several tags.

#### Parameters

##### definitions

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

##### supported

`boolean`

#### Returns

`void`

***

### tryGetTagDefinition()

```ts
tryGetTagDefinition(tagName): CssDocTagDefinition | undefined;
```

Defined in: [packages/core/src/configuration.ts:192](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L192)

Look up a tag definition by name (with or without a leading `@`).

#### Parameters

##### tagName

`string`

#### Returns

[`CssDocTagDefinition`](CssDocTagDefinition.md) \| `undefined`

***

### standardTags()

```ts
static standardTags(): CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:224](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/configuration.ts#L224)

A fresh set of the standard tag definitions (new instances on each call), built from the spec.

#### Returns

[`CssDocTagDefinition`](CssDocTagDefinition.md)[]
