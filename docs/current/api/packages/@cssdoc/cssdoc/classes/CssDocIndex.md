# Class: CssDocIndex

Defined in: [packages/index/src/index-model.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L57)

A queryable view over parsed records and, when available, their source spans.

Member-list methods return an empty array when the record is unknown. Structure methods return
`undefined` when the record or structure is absent. Name lookups use record names; class lookups
accept a base class with or without a leading dot.

## Constructors

### Constructor

```ts
new CssDocIndex(
   records, 
   file?, 
   matcher?, 
   customPropertyValues?, 
   globalPrecedence?, 
   releaseStages?
): CssDocIndex;
```

Defined in: [packages/index/src/index-model.ts:84](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L84)

Index already parsed records and retain their original order and source evidence.

#### Parameters

##### records

[`RecordInfo`](../interfaces/RecordInfo.md)[]

Authoring records with spans and CSS facts; no source is reparsed here.

##### file?

`string`

Optional filename used by returned navigation locations.

##### matcher?

[`ModifierMatcher`](../../core/classes/ModifierMatcher.md)

Recognition convention; defaults to a matcher for BEM.

##### customPropertyValues?

`ReadonlyMap`\<`string`, `string`\> = `...`

Effective values used for property hover/value-chain resolution.

##### globalPrecedence?

`"base"` \| `"global"` = `"base"`

Conflict preference for local versus global modifiers; defaults to base.

##### releaseStages?

readonly `string`[] = `DEFAULT_RELEASE_STAGES`

Active case-sensitive maturity vocabulary; copied into a set.

#### Returns

`CssDocIndex`

## Properties

### customPropertyValues

```ts
readonly customPropertyValues: ReadonlyMap<string, string>;
```

Defined in: [packages/index/src/index-model.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L65)

Every custom property's effective value (`--x: value` declarations and `@property` initial-values).

***

### file?

```ts
readonly file?: string;
```

Defined in: [packages/index/src/index-model.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L59)

Source filename attached to returned locations, when supplied.

***

### globalPrecedence

```ts
readonly globalPrecedence: "base" | "global";
```

Defined in: [packages/index/src/index-model.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L67)

The precedence model when multiple records define the same modifier.

***

### matcher

```ts
readonly matcher: ModifierMatcher;
```

Defined in: [packages/index/src/index-model.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L63)

The modifier matcher for this index's convention — how members are matched and rendered.

***

### records

```ts
readonly records: readonly RecordInfo[];
```

Defined in: [packages/index/src/index-model.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L61)

Indexed records in input order.

***

### releaseStages

```ts
readonly releaseStages: ReadonlySet<string>;
```

Defined in: [packages/index/src/index-model.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L69)

Release-stage names active when the model was parsed.

## Accessors

### entries

#### Get Signature

```ts
get entries(): CssDocEntry[];
```

Defined in: [packages/index/src/index-model.ts:128](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L128)

Every documented record's model entry.

##### Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

## Methods

### aliasOf()

```ts
aliasOf(base, modifier): 
  | {
  canonical?: string;
  canonicalSource?: "css" | "authored";
  note?: string;
  target?: string;
}
  | undefined;
```

Defined in: [packages/index/src/index-model.ts:260](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L260)

Find a modifier's alias mapping. Checks both base-specific and global modifiers, applying
[globalPrecedence](#globalprecedence) on conflicts.

#### Parameters

##### base

`string`

Record base class, with or without a leading dot.

##### modifier

`string`

Modifier class token or attribute expression.

#### Returns

The selected modifier's alias mapping, or `undefined`.

##### Type Literal

```ts
{
  canonical?: string;
  canonicalSource?: "css" | "authored";
  note?: string;
  target?: string;
}
```

###### canonical?

```ts
canonical?: string;
```

Modifier this alias maps to, when known.

###### canonicalSource?

```ts
canonicalSource?: "css" | "authored";
```

Origin of the canonical alias relationship.

###### note?

```ts
note?: string;
```

Authored alias guidance, when supplied.

###### target?

```ts
target?: string;
```

Original selector for the authored alias target.

***

`undefined`

***

### allCustomProperties()

```ts
allCustomProperties(): object[];
```

Defined in: [packages/index/src/index-model.ts:265](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L265)

Every declared custom property, paired with the record that declares it (for `var(...)` completion).

#### Returns

`object`[]

***

### allFunctions()

```ts
allFunctions(): object[];
```

Defined in: [packages/index/src/index-model.ts:277](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L277)

Every custom function, paired with its record.

#### Returns

`object`[]

***

### animationsFor()

```ts
animationsFor(name): CssAnimation[];
```

Defined in: [packages/index/src/index-model.ts:188](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L188)

The animations documented on the named record.

#### Parameters

##### name

`string`

#### Returns

[`CssAnimation`](../../core/interfaces/CssAnimation.md)[]

***

### componentForClass()

```ts
componentForClass(className): CssDocEntry | undefined;
```

Defined in: [packages/index/src/index-model.ts:138](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L138)

Look up a record by its base class.

#### Parameters

##### className

`string`

Base class, with or without a leading dot.

#### Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md) \| `undefined`

The matching record, or `undefined` if none exists.

***

### conditionsFor()

```ts
conditionsFor(name): CssCondition[];
```

Defined in: [packages/index/src/index-model.ts:183](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L183)

The conditions documented on the named record.

#### Parameters

##### name

`string`

#### Returns

[`CssCondition`](../../core/interfaces/CssCondition.md)[]

***

### customPropertiesFor()

```ts
customPropertiesFor(name): CssPropertyDeclared[];
```

Defined in: [packages/index/src/index-model.ts:168](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L168)

The custom properties declared by the named record, not properties it consumes.

#### Parameters

##### name

`string`

#### Returns

[`CssPropertyDeclared`](../../core/interfaces/CssPropertyDeclared.md)[]

***

### deprecationOf()

```ts
deprecationOf(base, modifier): 
  | {
  authoredTarget?: string;
  canonical?: string;
  canonicalSource?: "css" | "authored";
  note?: string;
  target?: string;
  targetSpan?: CssSourceSpan;
}
  | undefined;
```

Defined in: [packages/index/src/index-model.ts:248](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L248)

Find deprecation information for a modifier, including a matching `*` family. Checks both
base-specific and global modifiers, applying [globalPrecedence](#globalprecedence) on conflicts.

#### Parameters

##### base

`string`

Record base class, with or without a leading dot.

##### modifier

`string`

Modifier class token or attribute expression.

#### Returns

The selected modifier's deprecation information, or `undefined`.

##### Type Literal

```ts
{
  authoredTarget?: string;
  canonical?: string;
  canonicalSource?: "css" | "authored";
  note?: string;
  target?: string;
  targetSpan?: CssSourceSpan;
}
```

###### authoredTarget?

```ts
authoredTarget?: string;
```

Original authored replacement selector when CSS supplies the effective target.

###### canonical?

```ts
canonical?: string;
```

Modifier to use instead, when known.

###### canonicalSource?

```ts
canonicalSource?: "css" | "authored";
```

Origin of the effective canonical target.

###### note?

```ts
note?: string;
```

Authored replacement guidance, when supplied.

###### target?

```ts
target?: string;
```

Original selector for the effective replacement target.

###### targetSpan?

```ts
targetSpan?: CssSourceSpan;
```

Source span of the CSS comment that supplied the effective target.

***

`undefined`

***

### functionsFor()

```ts
functionsFor(name): CssFunction[];
```

Defined in: [packages/index/src/index-model.ts:173](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L173)

The custom functions documented on the named record.

#### Parameters

##### name

`string`

#### Returns

[`CssFunction`](../../core/interfaces/CssFunction.md)[]

***

### isModifier()

```ts
isModifier(base, modifier): boolean;
```

Defined in: [packages/index/src/index-model.ts:236](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L236)

Whether `modifier` (a class token or attribute expression) is a documented modifier of `base` —
an exact match, or an instance of a documented `*` family (`-icon-arrow` → `-icon-*`).
Checks both base-specific modifiers and global modifiers.

#### Parameters

##### base

`string`

Record base class, with or without a leading dot.

##### modifier

`string`

Modifier class token or attribute expression.

#### Returns

`boolean`

Whether a matching base-specific or global modifier exists.

***

### location()

```ts
location(name, key?): Location | undefined;
```

Defined in: [packages/index/src/index-model.ts:296](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L296)

Find a record or member's definition location. For records, the rule span takes precedence over
the record span.

#### Parameters

##### name

`string`

Record name.

##### key?

`string` = `"record"`

Member key from [memberKey](../functions/memberKey.md), or `record` (the default) for the record itself.

#### Returns

[`Location`](../interfaces/Location.md) \| `undefined`

The location, or `undefined` if the record or span is unknown.

***

### modifierFor()

```ts
modifierFor(base, wanted): CssModifier | undefined;
```

Defined in: [packages/index/src/index-model.ts:209](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L209)

Finds a modifier by its CSS member name, honoring global precedence.

#### Parameters

##### base

`string`

Record base class, with or without a leading dot.

##### wanted

`string`

Modifier class token or attribute expression.

#### Returns

[`CssModifier`](../../core/interfaces/CssModifier.md) \| `undefined`

The matching modifier, including its documentation name.

***

### modifiersFor()

```ts
modifiersFor(name): CssModifier[];
```

Defined in: [packages/index/src/index-model.ts:153](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L153)

The modifiers documented on the named record.

#### Parameters

##### name

`string`

#### Returns

[`CssModifier`](../../core/interfaces/CssModifier.md)[]

***

### partsFor()

```ts
partsFor(name): CssPart[];
```

Defined in: [packages/index/src/index-model.ts:158](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L158)

The selector-derived parts documented on the named record.

#### Parameters

##### name

`string`

#### Returns

[`CssPart`](../../core/interfaces/CssPart.md)[]

***

### recordInfo()

```ts
recordInfo(name): RecordInfo | undefined;
```

Defined in: [packages/index/src/index-model.ts:143](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L143)

The full [RecordInfo](../interfaces/RecordInfo.md) for a record name.

#### Parameters

##### name

`string`

#### Returns

[`RecordInfo`](../interfaces/RecordInfo.md) \| `undefined`

***

### recordsForName()

```ts
recordsForName(name): readonly RecordInfo[];
```

Defined in: [packages/index/src/index-model.ts:148](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L148)

All records with a name, preserving duplicates and input order.

#### Parameters

##### name

`string`

#### Returns

readonly [`RecordInfo`](../interfaces/RecordInfo.md)[]

***

### resolveCustomProperty()

```ts
resolveCustomProperty(name): object;
```

Defined in: [packages/index/src/index-model.ts:115](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L115)

A custom property's declared value and its fully resolved value — following `var()` references
through the index to a terminal literal, the way browser dev tools do. `resolved` is omitted when
nothing was followed (no `var()`, or the chain couldn't be resolved further).

#### Parameters

##### name

`string`

Custom-property name, including `--`.

#### Returns

The declared and, if different, resolved values; an empty object when unknown.

##### declared?

```ts
declared?: string;
```

Value stored for the property, if present.

##### resolved?

```ts
resolved?: string;
```

Value after resolving references, if it differs from the declared value.

***

### shadowPartsFor()

```ts
shadowPartsFor(name): CssPart[];
```

Defined in: [packages/index/src/index-model.ts:163](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L163)

The shadow parts documented on the named record.

#### Parameters

##### name

`string`

#### Returns

[`CssPart`](../../core/interfaces/CssPart.md)[]

***

### statesFor()

```ts
statesFor(name): CssState[];
```

Defined in: [packages/index/src/index-model.ts:178](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L178)

The states documented on the named record.

#### Parameters

##### name

`string`

#### Returns

[`CssState`](../../core/interfaces/CssState.md)[]

***

### structureFor()

```ts
structureFor(name): StructureNode[] | undefined;
```

Defined in: [packages/index/src/index-model.ts:193](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L193)

The named record's structure tree, if present.

#### Parameters

##### name

`string`

#### Returns

[`StructureNode`](../../core/interfaces/StructureNode.md)[] \| `undefined`

***

### structureVariantsFor()

```ts
structureVariantsFor(name): 
  | StructureVariant[]
  | undefined;
```

Defined in: [packages/index/src/index-model.ts:198](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L198)

The named record's alternative structure trees, if present.

#### Parameters

##### name

`string`

#### Returns

  \| [`StructureVariant`](../../core/interfaces/StructureVariant.md)[]
  \| `undefined`

***

### toManifest()

```ts
toManifest(): CssDocManifest;
```

Defined in: [packages/index/src/index-model.ts:310](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/index-model.ts#L310)

A stable, serializable snapshot.

#### Returns

[`CssDocManifest`](../interfaces/CssDocManifest.md)
