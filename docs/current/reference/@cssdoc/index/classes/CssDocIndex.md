# Class: CssDocIndex

Defined in: [packages/index/src/index.ts:294](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L294)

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
   globalPrecedence?
): CssDocIndex;
```

Defined in: [packages/index/src/index.ts:308](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L308)

#### Parameters

##### records

[`RecordInfo`](../interfaces/RecordInfo.md)[]

##### file?

`string`

##### matcher?

[`ModifierMatcher`](../../core/classes/ModifierMatcher.md)

##### customPropertyValues?

`ReadonlyMap`\<`string`, `string`\> = `...`

##### globalPrecedence?

`"base"` \| `"global"` = `"base"`

#### Returns

`CssDocIndex`

## Properties

### customPropertyValues

```ts
readonly customPropertyValues: ReadonlyMap<string, string>;
```

Defined in: [packages/index/src/index.ts:302](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L302)

Every custom property's effective value (`--x: value` declarations and `@property` initial-values).

***

### file?

```ts
readonly file?: string;
```

Defined in: [packages/index/src/index.ts:296](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L296)

Source filename attached to returned locations, when supplied.

***

### globalPrecedence

```ts
readonly globalPrecedence: "base" | "global";
```

Defined in: [packages/index/src/index.ts:304](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L304)

The precedence model when multiple records define the same modifier.

***

### matcher

```ts
readonly matcher: ModifierMatcher;
```

Defined in: [packages/index/src/index.ts:300](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L300)

The modifier matcher for this index's convention — how members are matched and rendered.

***

### records

```ts
readonly records: readonly RecordInfo[];
```

Defined in: [packages/index/src/index.ts:298](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L298)

Indexed records in input order.

## Accessors

### entries

#### Get Signature

```ts
get entries(): CssDocEntry[];
```

Defined in: [packages/index/src/index.ts:347](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L347)

Every documented record's model entry.

##### Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

## Methods

### aliasOf()

```ts
aliasOf(base, modifier):
  | {
  canonical?: string;
  note?: string;
}
  | undefined;
```

Defined in: [packages/index/src/index.ts:478](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L478)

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
  note?: string;
}
```

###### canonical?

```ts
canonical?: string;
```

Canonical modifier, when known.

###### note?

```ts
note?: string;
```

Authored alias guidance, when supplied.

***

`undefined`

***

### allCustomProperties()

```ts
allCustomProperties(): object[];
```

Defined in: [packages/index/src/index.ts:493](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L493)

Every declared custom property, paired with the record that declares it (for `var(...)` completion).

#### Returns

`object`[]

***

### allFunctions()

```ts
allFunctions(): object[];
```

Defined in: [packages/index/src/index.ts:505](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L505)

Every custom function, paired with its record.

#### Returns

`object`[]

***

### animationsFor()

```ts
animationsFor(name): CssAnimation[];
```

Defined in: [packages/index/src/index.ts:402](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L402)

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

Defined in: [packages/index/src/index.ts:357](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L357)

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

Defined in: [packages/index/src/index.ts:397](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L397)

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

Defined in: [packages/index/src/index.ts:382](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L382)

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
  canonical?: string;
  note?: string;
}
  | undefined;
```

Defined in: [packages/index/src/index.ts:456](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L456)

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
  canonical?: string;
  note?: string;
}
```

###### canonical?

```ts
canonical?: string;
```

Replacement modifier, when known.

###### note?

```ts
note?: string;
```

Authored deprecation guidance, when supplied.

***

`undefined`

***

### functionsFor()

```ts
functionsFor(name): CssFunction[];
```

Defined in: [packages/index/src/index.ts:387](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L387)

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

Defined in: [packages/index/src/index.ts:444](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L444)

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

Defined in: [packages/index/src/index.ts:524](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L524)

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

### modifiersFor()

```ts
modifiersFor(name): CssModifier[];
```

Defined in: [packages/index/src/index.ts:367](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L367)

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

Defined in: [packages/index/src/index.ts:372](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L372)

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

Defined in: [packages/index/src/index.ts:362](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L362)

The full [RecordInfo](../interfaces/RecordInfo.md) for a record name.

#### Parameters

##### name

`string`

#### Returns

[`RecordInfo`](../interfaces/RecordInfo.md) \| `undefined`

***

### resolveCustomProperty()

```ts
resolveCustomProperty(name): object;
```

Defined in: [packages/index/src/index.ts:334](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L334)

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

Defined in: [packages/index/src/index.ts:377](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L377)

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

Defined in: [packages/index/src/index.ts:392](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L392)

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

Defined in: [packages/index/src/index.ts:407](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L407)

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

Defined in: [packages/index/src/index.ts:412](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L412)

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

Defined in: [packages/index/src/index.ts:538](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L538)

A stable, serializable snapshot.

#### Returns

[`CssDocManifest`](../interfaces/CssDocManifest.md)
