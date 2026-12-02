# Class: CssDocIndex

Defined in: [packages/index/src/index.ts:252](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L252)

A queryable view over the parsed records.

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

Defined in: [packages/index/src/index.ts:264](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L264)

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

Defined in: [packages/index/src/index.ts:258](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L258)

Every custom property's effective value (`--x: value` declarations and `@property` initial-values).

***

### file?

```ts
readonly file?: string;
```

Defined in: [packages/index/src/index.ts:253](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L253)

***

### globalPrecedence

```ts
readonly globalPrecedence: "base" | "global";
```

Defined in: [packages/index/src/index.ts:260](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L260)

The precedence model when multiple records define the same modifier.

***

### matcher

```ts
readonly matcher: ModifierMatcher;
```

Defined in: [packages/index/src/index.ts:256](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L256)

The modifier matcher for this index's convention — how members are matched and rendered.

***

### records

```ts
readonly records: readonly RecordInfo[];
```

Defined in: [packages/index/src/index.ts:254](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L254)

## Accessors

### entries

#### Get Signature

```ts
get entries(): CssDocEntry[];
```

Defined in: [packages/index/src/index.ts:295](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L295)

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

Defined in: [packages/index/src/index.ts:383](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L383)

The alias mapping of a modifier on `base`, if documented as an alias.
Checks both base-specific and global modifiers (applying globalPrecedence logic).

#### Parameters

##### base

`string`

##### modifier

`string`

#### Returns

  \| \{
  `canonical?`: `string`;
  `note?`: `string`;
\}
  \| `undefined`

***

### allCustomProperties()

```ts
allCustomProperties(): object[];
```

Defined in: [packages/index/src/index.ts:388](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L388)

Every declared custom property, paired with the record that declares it (for `var(...)` completion).

#### Returns

`object`[]

***

### allFunctions()

```ts
allFunctions(): object[];
```

Defined in: [packages/index/src/index.ts:395](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L395)

Every custom function, paired with its record.

#### Returns

`object`[]

***

### animationsFor()

```ts
animationsFor(name): CssAnimation[];
```

Defined in: [packages/index/src/index.ts:337](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L337)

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

Defined in: [packages/index/src/index.ts:300](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L300)

The record whose base class matches `className` (with or without a leading dot).

#### Parameters

##### className

`string`

#### Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md) \| `undefined`

***

### conditionsFor()

```ts
conditionsFor(name): CssCondition[];
```

Defined in: [packages/index/src/index.ts:333](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L333)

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

Defined in: [packages/index/src/index.ts:321](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L321)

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

Defined in: [packages/index/src/index.ts:377](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L377)

The deprecation of a modifier on `base`, if it is deprecated (including via a `*` family).
Checks both base-specific and global modifiers (applying globalPrecedence logic).

#### Parameters

##### base

`string`

##### modifier

`string`

#### Returns

  \| \{
  `canonical?`: `string`;
  `note?`: `string`;
\}
  \| `undefined`

***

### functionsFor()

```ts
functionsFor(name): CssFunction[];
```

Defined in: [packages/index/src/index.ts:325](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L325)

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

Defined in: [packages/index/src/index.ts:371](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L371)

Whether `modifier` (a class token or attribute expression) is a documented modifier of `base` —
an exact match, or an instance of a documented `*` family (`-icon-arrow` → `-icon-*`).
Checks both base-specific modifiers and global modifiers.

#### Parameters

##### base

`string`

##### modifier

`string`

#### Returns

`boolean`

***

### location()

```ts
location(name, key?): Location | undefined;
```

Defined in: [packages/index/src/index.ts:402](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L402)

The definition location of a record member (or the record itself), if a span is known.

#### Parameters

##### name

`string`

##### key?

`string` = `"record"`

#### Returns

[`Location`](../interfaces/Location.md) \| `undefined`

***

### modifiersFor()

```ts
modifiersFor(name): CssModifier[];
```

Defined in: [packages/index/src/index.ts:309](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L309)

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

Defined in: [packages/index/src/index.ts:313](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L313)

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

Defined in: [packages/index/src/index.ts:305](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L305)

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

Defined in: [packages/index/src/index.ts:287](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L287)

A custom property's declared value and its fully resolved value — following `var()` references
through the index to a terminal literal, the way browser dev tools do. `resolved` is omitted when
nothing was followed (no `var()`, or the chain couldn't be resolved further).

#### Parameters

##### name

`string`

#### Returns

`object`

##### declared?

```ts
declared?: string;
```

##### resolved?

```ts
resolved?: string;
```

***

### shadowPartsFor()

```ts
shadowPartsFor(name): CssPart[];
```

Defined in: [packages/index/src/index.ts:317](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L317)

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

Defined in: [packages/index/src/index.ts:329](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L329)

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

Defined in: [packages/index/src/index.ts:341](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L341)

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

Defined in: [packages/index/src/index.ts:345](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L345)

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

Defined in: [packages/index/src/index.ts:416](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/index/src/index.ts#L416)

A stable, serializable snapshot.

#### Returns

[`CssDocManifest`](../interfaces/CssDocManifest.md)
