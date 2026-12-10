# Class: CssDocConfiguration

Defined in: [packages/core/src/configuration.ts:334](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L334)

A parse configuration: the set of tag definitions plus which are supported. Construct one to get the
full standard vocabulary, then add custom tags or disable standard ones.

## Example

```ts
import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";

const config = new CssDocConfiguration();
config.addTagDefinition(new CssDocTagDefinition({ tagName: "@fixture-token", syntaxKind: "block" }), true);
const model = parseCssDocs(css, { configuration: config });
```

## Constructors

### Constructor

```ts
new CssDocConfiguration(): CssDocConfiguration;
```

Defined in: [packages/core/src/configuration.ts:351](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L351)

Create an independent standard vocabulary with built-in stages and default parser policies.

#### Returns

`CssDocConfiguration`

## Properties

### standardTagNames

```ts
readonly static standardTagNames: readonly string[] = CSSDOC_TAG_NAMES;
```

Defined in: [packages/core/src/configuration.ts:618](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L618)

The names (without `@`) of every standard tag — the canonical vocabulary from `@cssdoc/spec`.

## Accessors

### globalPrecedence

#### Get Signature

```ts
get globalPrecedence(): "base" | "global";
```

Defined in: [packages/core/src/configuration.ts:409](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L409)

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

Defined in: [packages/core/src/configuration.ts:366](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L366)

How inline `/* … */` comments combine with tag prose (defaults to `append`).

##### Returns

[`InlineCommentMode`](../type-aliases/InlineCommentMode.md)

***

### modifierConvention

#### Get Signature

```ts
get modifierConvention(): ModifierConvention;
```

Defined in: [packages/core/src/configuration.ts:356](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L356)

The resolved modifier convention this configuration parses with (defaults to BEM).

##### Returns

[`ModifierConvention`](../interfaces/ModifierConvention.md)

***

### releaseStageNames

#### Get Signature

```ts
get releaseStageNames(): readonly string[];
```

Defined in: [packages/core/src/configuration.ts:396](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L396)

The active release-stage names, in stable insertion order.

##### Returns

readonly `string`[]

***

### supportedTagDefinitions

#### Get Signature

```ts
get supportedTagDefinitions(): readonly CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:521](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L521)

Only the tag definitions that are currently supported.

##### Returns

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

***

### tagDefinitions

#### Get Signature

```ts
get tagDefinitions(): readonly CssDocTagDefinition[];
```

Defined in: [packages/core/src/configuration.ts:516](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L516)

Every registered tag definition, in registration order.

##### Returns

readonly [`CssDocTagDefinition`](CssDocTagDefinition.md)[]

## Methods

### addReleaseStages()

```ts
addReleaseStages(stages): void;
```

Defined in: [packages/core/src/configuration.ts:376](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L376)

Add custom release-stage names.

#### Parameters

##### stages

readonly `string`[]

#### Returns

`void`

***

### addTagDefinition()

```ts
addTagDefinition(definition, supported?): void;
```

Defined in: [packages/core/src/configuration.ts:531](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L531)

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

Defined in: [packages/core/src/configuration.ts:552](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L552)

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

### inheritancePolicy()

```ts
inheritancePolicy(
   field, 
   repeat, 
   remarkKind?
): InheritancePolicy;
```

Defined in: [packages/core/src/configuration.ts:463](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L463)

Resolve the inheritance policy for a prose field or a remark kind.

#### Parameters

##### field

`string`

##### repeat

`boolean`

##### remarkKind?

`string`

#### Returns

[`InheritancePolicy`](../type-aliases/InheritancePolicy.md)

***

### isReleaseStage()

```ts
isReleaseStage(stage): boolean;
```

Defined in: [packages/core/src/configuration.ts:401](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L401)

Check whether a release-stage name is in the effective vocabulary.

#### Parameters

##### stage

`string`

#### Returns

`boolean`

***

### isRemarkKindEnabled()

```ts
isRemarkKindEnabled(kind): boolean;
```

Defined in: [packages/core/src/configuration.ts:478](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L478)

Whether a known remark kind is enabled. Unknown and disabled kinds return false.

#### Parameters

##### kind

`string`

#### Returns

`boolean`

***

### isRemarkKindKnown()

```ts
isRemarkKindKnown(kind): boolean;
```

Defined in: [packages/core/src/configuration.ts:471](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L471)

Whether a remark kind is built in or explicitly configured.

#### Parameters

##### kind

`string`

#### Returns

`boolean`

***

### isTagSupported()

```ts
isTagSupported(definition): boolean;
```

Defined in: [packages/core/src/configuration.ts:572](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L572)

Test whether this exact definition is enabled.

#### Parameters

##### definition

[`CssDocTagDefinition`](CssDocTagDefinition.md)

The registered definition to check.

#### Returns

`boolean`

Whether the definition is in the supported set.

***

### proseModeFor()

```ts
proseModeFor(tagName, remarkKind?): ProseMode;
```

Defined in: [packages/core/src/configuration.ts:498](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L498)

Resolve prose mode by remark kind, canonical tag, then global setting.

#### Parameters

##### tagName

`string`

A registered block tag or its alias.

##### remarkKind?

`string`

An optional `@remarks` kind.

#### Returns

[`ProseMode`](../type-aliases/ProseMode.md)

The selected mode, defaulting to `markdown`.

#### Throws

If the tag isn't registered as a block or record tag.

***

### remarkVisibilityFor()

```ts
remarkVisibilityFor(kind): RemarkVisibility;
```

Defined in: [packages/core/src/configuration.ts:484](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L484)

Resolve a remark kind's output visibility; unmarked `todo` remarks remain private.

#### Parameters

##### kind

`string`

#### Returns

[`RemarkVisibility`](../type-aliases/RemarkVisibility.md)

***

### removeReleaseStages()

```ts
removeReleaseStages(stages): void;
```

Defined in: [packages/core/src/configuration.ts:381](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L381)

Remove release-stage names from the effective vocabulary.

#### Parameters

##### stages

readonly `string`[]

#### Returns

`void`

***

### resetSupportForTag()

```ts
resetSupportForTag(definition): void;
```

Defined in: [packages/core/src/configuration.ts:588](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L588)

Restore one tag's support state to its registered or vocabulary-level default.

#### Parameters

##### definition

[`CssDocTagDefinition`](CssDocTagDefinition.md)

#### Returns

`void`

***

### resetSupportForTags()

```ts
resetSupportForTags(): void;
```

Defined in: [packages/core/src/configuration.ts:603](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L603)

Restore every registered tag's support state to its default.

#### Returns

`void`

***

### setGlobalPrecedence()

```ts
setGlobalPrecedence(mode): void;
```

Defined in: [packages/core/src/configuration.ts:414](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L414)

Set the global-modifier precedence (see [globalPrecedence](#globalprecedence)).

#### Parameters

##### mode

`"base"` \| `"global"`

#### Returns

`void`

***

### setInheritanceSettings()

```ts
setInheritanceSettings(settings): void;
```

Defined in: [packages/core/src/configuration.ts:451](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L451)

Apply record-level documentation inheritance policies.

#### Parameters

##### settings

[`DocumentationInheritanceSettings`](../interfaces/DocumentationInheritanceSettings.md)

#### Returns

`void`

***

### setInlineComments()

```ts
setInlineComments(mode): void;
```

Defined in: [packages/core/src/configuration.ts:371](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L371)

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

Defined in: [packages/core/src/configuration.ts:361](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L361)

Set the modifier convention from a preset name or a custom [ModifierConvention](../interfaces/ModifierConvention.md).

#### Parameters

##### input

[`ModifierConventionInput`](../type-aliases/ModifierConventionInput.md)

#### Returns

`void`

***

### setNoStandardTags()

```ts
setNoStandardTags(disabled?): void;
```

Defined in: [packages/core/src/configuration.ts:608](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L608)

Enable or disable every standard tag (custom tags added later remain supported).

#### Parameters

##### disabled?

`boolean` = `true`

#### Returns

`void`

***

### setProseSettings()

```ts
setProseSettings(settings): void;
```

Defined in: [packages/core/src/configuration.ts:424](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L424)

Apply prose settings over previously configured values.

#### Parameters

##### settings

[`ProseSettings`](../interfaces/ProseSettings.md)

Global and scoped overrides; null clears an override.

#### Returns

`void`

#### Throws

If a mode, tag, or remark kind is invalid.

***

### setRemarksSettings()

```ts
setRemarksSettings(settings): void;
```

Defined in: [packages/core/src/configuration.ts:436](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L436)

Apply remark-kind definitions and policy overrides over previously configured values.

#### Parameters

##### settings

[`RemarksSettings`](../interfaces/RemarksSettings.md)

#### Returns

`void`

***

### setSupportForTag()

```ts
setSupportForTag(definition, supported): void;
```

Defined in: [packages/core/src/configuration.ts:582](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L582)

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

Defined in: [packages/core/src/configuration.ts:598](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L598)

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

Defined in: [packages/core/src/configuration.ts:562](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L562)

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

Defined in: [packages/core/src/configuration.ts:621](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L621)

A fresh set of the standard tag definitions (new instances on each call), built from the spec.

#### Returns

[`CssDocTagDefinition`](CssDocTagDefinition.md)[]
