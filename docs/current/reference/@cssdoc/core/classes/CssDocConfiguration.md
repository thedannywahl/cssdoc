# Class: CssDocConfiguration

Defined in: [packages/core/src/configuration.ts:123](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L123)

A parse configuration: the set of tag definitions plus which are supported. Construct one to get the
full standard vocabulary, then add custom tags or disable standard ones.

## Example

```ts
import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";

const config = new CssDocConfiguration();
config.addTagDefinition(new CssDocTagDefinition({ tagName: "@token", syntaxKind: "block" }), true);
const model = parseCssDocs(css, { configuration: config });
```

## Constructors

### Constructor

```ts
new CssDocConfiguration(): CssDocConfiguration;
```

Defined in: [packages/core/src/configuration.ts:131](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L131)

#### Returns

`CssDocConfiguration`

## Properties

### standardTagNames

```ts
readonly static standardTagNames: readonly string[] = CSSDOC_TAG_NAMES;
```

Defined in: [packages/core/src/configuration.ts:255](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L255)

The names (without `@`) of every standard tag — the canonical vocabulary from `@cssdoc/spec`.

## Accessors

### globalPrecedence

#### Get Signature

```ts
get globalPrecedence(): "base" | "global";
```

Defined in: [packages/core/src/configuration.ts:159](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L159)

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

Defined in: [packages/core/src/configuration.ts:146](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L146)

How inline `/* … */` comments combine with tag prose (defaults to `append`).

##### Returns

[`InlineCommentMode`](../type-aliases/InlineCommentMode.md)

***

### modifierConvention

#### Get Signature

```ts
get modifierConvention(): ModifierConvention;
```

Defined in: [packages/core/src/configuration.ts:136](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L136)

The resolved modifier convention this configuration parses with (defaults to BEM).

##### Returns

[`ModifierConvention`](../interfaces/ModifierConvention.md)

***

### supportedTagDefinitions

#### Get Signature

```ts
get supportedTagDefinitions(): readonly CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:174](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L174)

Only the tag definitions that are currently supported.

##### Returns

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

***

### tagDefinitions

#### Get Signature

```ts
get tagDefinitions(): readonly CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:169](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L169)

Every registered tag definition, in registration order.

##### Returns

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

## Methods

### addTagDefinition()

```ts
addTagDefinition(definition, supported?): void;
```

Defined in: [packages/core/src/configuration.ts:184](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L184)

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

Defined in: [packages/core/src/configuration.ts:201](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L201)

Register definitions in order, replacing any existing definitions with the same names.

#### Parameters

##### definitions

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

Definitions to register.

##### supported?

`boolean` = `true`

Whether to enable each definition; defaults to `true`.

#### Returns

`void`

***

### isTagSupported()

```ts
isTagSupported(definition): boolean;
```

Defined in: [packages/core/src/configuration.ts:221](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L221)

Test whether this exact definition is enabled.

#### Parameters

##### definition

[`CssDocTagDefinition`](CssDocTagDefinition.md)

The registered definition to check.

#### Returns

`boolean`

Whether the definition is in the supported set.

***

### setGlobalPrecedence()

```ts
setGlobalPrecedence(mode): void;
```

Defined in: [packages/core/src/configuration.ts:164](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L164)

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

Defined in: [packages/core/src/configuration.ts:151](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L151)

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

Defined in: [packages/core/src/configuration.ts:141](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L141)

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

Defined in: [packages/core/src/configuration.ts:247](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L247)

Disable support for every standard tag (custom tags added later remain supported).

#### Returns

`void`

***

### setSupportForTag()

```ts
setSupportForTag(definition, supported): void;
```

Defined in: [packages/core/src/configuration.ts:231](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L231)

Enable or disable a tag definition without changing its registration.

#### Parameters

##### definition

[`CssDocTagDefinition`](CssDocTagDefinition.md)

The definition whose support state to change.

##### supported

`boolean`

Whether to enable the definition.

#### Returns

`void`

***

### setSupportForTags()

```ts
setSupportForTags(definitions, supported): void;
```

Defined in: [packages/core/src/configuration.ts:242](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L242)

Enable or disable several definitions without changing their registration.

#### Parameters

##### definitions

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

The definitions whose support state to change.

##### supported

`boolean`

Whether to enable the definitions.

#### Returns

`void`

***

### tryGetTagDefinition()

```ts
tryGetTagDefinition(tagName): CssDocTagDefinition | undefined;
```

Defined in: [packages/core/src/configuration.ts:211](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L211)

Look up a tag definition, whether or not it is supported.

#### Parameters

##### tagName

`string`

The name with or without a leading `@`.

#### Returns

[`CssDocTagDefinition`](CssDocTagDefinition.md) \| `undefined`

The registered definition, or `undefined` if none exists.

***

### standardTags()

```ts
static standardTags(): CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:258](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/configuration.ts#L258)

A fresh set of the standard tag definitions (new instances on each call), built from the spec.

#### Returns

[`CssDocTagDefinition`](CssDocTagDefinition.md)[]
