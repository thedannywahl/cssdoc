# Class: ArkErrors

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L34)

The errors returned by a Type on invalid input, one issue for each failed
check in the order each failed, as a standalone validator returns them.

## Extends

- `Issues`

## Constructors

### Constructor

```ts
new ArkErrors(config): ArkErrors;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L49)

#### Parameters

##### config

###### after

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"after"`\>;
  `description?`: `DescriptionConfig`\<`"after"`\>;
  `expected?`: `ExpectedConfig`\<`"after"`\>;
  `message?`: `MessageConfig`\<`"after"`\>;
\}\>\>

###### alias

`Required`\<`Readonly`\<\{
  `description?`: `DescriptionConfig`\<`"alias"`\>;
\}\>\>

###### before

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"before"`\>;
  `description?`: `DescriptionConfig`\<`"before"`\>;
  `expected?`: `ExpectedConfig`\<`"before"`\>;
  `message?`: `MessageConfig`\<`"before"`\>;
\}\>\>

###### dateAllowsInvalid

`boolean`

###### discriminant

`Readonly`\<`ErrorConfig`\<`"discriminant"`\>\>

###### divisor

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"divisor"`\>;
  `description?`: `DescriptionConfig`\<`"divisor"`\>;
  `expected?`: `ExpectedConfig`\<`"divisor"`\>;
  `message?`: `MessageConfig`\<`"divisor"`\>;
\}\>\>

###### domain

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"domain"`\>;
  `description?`: `DescriptionConfig`\<`"domain"`\>;
  `expected?`: `ExpectedConfig`\<`"domain"`\>;
  `message?`: `MessageConfig`\<`"domain"`\>;
\}\>\>

###### errors

`ErrorDetail`

###### exactLength

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"exactLength"`\>;
  `description?`: `DescriptionConfig`\<`"exactLength"`\>;
  `expected?`: `ExpectedConfig`\<`"exactLength"`\>;
  `message?`: `MessageConfig`\<`"exactLength"`\>;
\}\>\>

###### exactOptionalPropertyTypes

`boolean`

###### index

`Required`\<`Readonly`\<\{
  `description?`: `DescriptionConfig`\<`"index"`\>;
\}\>\>

###### intersection

`Required`\<`Readonly`\<\{
  `description?`: `DescriptionConfig`\<`"intersection"`\>;
\}\>\>

###### jitless

`boolean`

###### keywords

`Record`\<`string`, `TypeMeta.Collapsible` \| `undefined`\>

###### locale

`Resolved`\<`KeywordPhraseAlias`\>

###### max

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"max"`\>;
  `description?`: `DescriptionConfig`\<`"max"`\>;
  `expected?`: `ExpectedConfig`\<`"max"`\>;
  `message?`: `MessageConfig`\<`"max"`\>;
\}\>\>

###### maxLength

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"maxLength"`\>;
  `description?`: `DescriptionConfig`\<`"maxLength"`\>;
  `expected?`: `ExpectedConfig`\<`"maxLength"`\>;
  `message?`: `MessageConfig`\<`"maxLength"`\>;
\}\>\>

###### min

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"min"`\>;
  `description?`: `DescriptionConfig`\<`"min"`\>;
  `expected?`: `ExpectedConfig`\<`"min"`\>;
  `message?`: `MessageConfig`\<`"min"`\>;
\}\>\>

###### minLength

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"minLength"`\>;
  `description?`: `DescriptionConfig`\<`"minLength"`\>;
  `expected?`: `ExpectedConfig`\<`"minLength"`\>;
  `message?`: `MessageConfig`\<`"minLength"`\>;
\}\>\>

###### morph

`Required`\<`Readonly`\<\{
  `description?`: `DescriptionConfig`\<`"morph"`\>;
\}\>\>

###### mutatesInput

`MutatesInput`

###### notEqual

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"notEqual"`\>;
  `description?`: `DescriptionConfig`\<`"notEqual"`\>;
  `expected?`: `ExpectedConfig`\<`"notEqual"`\>;
  `message?`: `MessageConfig`\<`"notEqual"`\>;
\}\>\>

###### notEqualLength

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"notEqualLength"`\>;
  `description?`: `DescriptionConfig`\<`"notEqualLength"`\>;
  `expected?`: `ExpectedConfig`\<`"notEqualLength"`\>;
  `message?`: `MessageConfig`\<`"notEqualLength"`\>;
\}\>\>

###### numberAllowsInfinity

`boolean`

###### numberAllowsNaN

`boolean`

###### onFail

  \| [`Handler`](../namespaces/ArkErrors/type-aliases/Handler.md)\<`unknown`\>
  \| `null`

###### onUndeclaredKey

`UndeclaredKeyBehavior`

###### optional

`Required`\<`Readonly`\<\{
  `description?`: `DescriptionConfig`\<`"optional"`\>;
\}\>\>

###### pattern

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"pattern"`\>;
  `description?`: `DescriptionConfig`\<`"pattern"`\>;
  `expected?`: `ExpectedConfig`\<`"pattern"`\>;
  `message?`: `MessageConfig`\<`"pattern"`\>;
\}\>\>

###### predicate

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"predicate"`\>;
  `description?`: `DescriptionConfig`\<`"predicate"`\>;
  `expected?`: `ExpectedConfig`\<`"predicate"`\>;
  `message?`: `MessageConfig`\<`"predicate"`\>;
\}\>\>

###### proto

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"proto"`\>;
  `description?`: `DescriptionConfig`\<`"proto"`\>;
  `expected?`: `ExpectedConfig`\<`"proto"`\>;
  `message?`: `MessageConfig`\<`"proto"`\>;
\}\>\>

###### required

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"required"`\>;
  `description?`: `DescriptionConfig`\<`"required"`\>;
  `expected?`: `ExpectedConfig`\<`"required"`\>;
  `message?`: `MessageConfig`\<`"required"`\>;
\}\>\>

###### sequence

`Required`\<`Readonly`\<\{
  `description?`: `DescriptionConfig`\<`"sequence"`\>;
\}\>\>

###### structure

`Required`\<`Readonly`\<\{
  `description?`: `DescriptionConfig`\<`"structure"`\>;
\}\>\>

###### toJsonSchema

`Context`

###### undeclared

`Readonly`\<`ErrorConfig`\<`"undeclared"`\>\>

###### union

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"union"`\>;
  `description?`: `DescriptionConfig`\<`"union"`\>;
  `expected?`: `ExpectedConfig`\<`"union"`\>;
  `message?`: `MessageConfig`\<`"union"`\>;
\}\>\>

###### unit

`Required`\<`Readonly`\<\{
  `actual?`: `ActualConfig`\<`"unit"`\>;
  `description?`: `DescriptionConfig`\<`"unit"`\>;
  `expected?`: `ExpectedConfig`\<`"unit"`\>;
  `message?`: `MessageConfig`\<`"unit"`\>;
\}\>\>

#### Returns

`ArkErrors`

#### Overrides

`BaseArkErrors.constructor`

## Properties

### \[configKey\]

```ts
[configKey]: object;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:48](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L48)

#### after

```ts
after: Required<Readonly<{
  actual?: ActualConfig<"after">;
  description?: DescriptionConfig<"after">;
  expected?: ExpectedConfig<"after">;
  message?: MessageConfig<"after">;
}>>;
```

#### alias

```ts
alias: Required<Readonly<{
  description?: DescriptionConfig<"alias">;
}>>;
```

#### before

```ts
before: Required<Readonly<{
  actual?: ActualConfig<"before">;
  description?: DescriptionConfig<"before">;
  expected?: ExpectedConfig<"before">;
  message?: MessageConfig<"before">;
}>>;
```

#### dateAllowsInvalid

```ts
readonly dateAllowsInvalid: boolean;
```

#### discriminant

```ts
readonly discriminant: Readonly<ErrorConfig<"discriminant">>;
```

#### divisor

```ts
divisor: Required<Readonly<{
  actual?: ActualConfig<"divisor">;
  description?: DescriptionConfig<"divisor">;
  expected?: ExpectedConfig<"divisor">;
  message?: MessageConfig<"divisor">;
}>>;
```

#### domain

```ts
domain: Required<Readonly<{
  actual?: ActualConfig<"domain">;
  description?: DescriptionConfig<"domain">;
  expected?: ExpectedConfig<"domain">;
  message?: MessageConfig<"domain">;
}>>;
```

#### errors

```ts
readonly errors: ErrorDetail;
```

#### exactLength

```ts
exactLength: Required<Readonly<{
  actual?: ActualConfig<"exactLength">;
  description?: DescriptionConfig<"exactLength">;
  expected?: ExpectedConfig<"exactLength">;
  message?: MessageConfig<"exactLength">;
}>>;
```

#### exactOptionalPropertyTypes

```ts
readonly exactOptionalPropertyTypes: boolean;
```

#### index

```ts
index: Required<Readonly<{
  description?: DescriptionConfig<"index">;
}>>;
```

#### intersection

```ts
intersection: Required<Readonly<{
  description?: DescriptionConfig<"intersection">;
}>>;
```

#### jitless

```ts
readonly jitless: boolean;
```

#### keywords

```ts
readonly keywords: Record<string, TypeMeta.Collapsible | undefined>;
```

#### locale

```ts
readonly locale: Resolved<KeywordPhraseAlias>;
```

#### max

```ts
max: Required<Readonly<{
  actual?: ActualConfig<"max">;
  description?: DescriptionConfig<"max">;
  expected?: ExpectedConfig<"max">;
  message?: MessageConfig<"max">;
}>>;
```

#### maxLength

```ts
maxLength: Required<Readonly<{
  actual?: ActualConfig<"maxLength">;
  description?: DescriptionConfig<"maxLength">;
  expected?: ExpectedConfig<"maxLength">;
  message?: MessageConfig<"maxLength">;
}>>;
```

#### min

```ts
min: Required<Readonly<{
  actual?: ActualConfig<"min">;
  description?: DescriptionConfig<"min">;
  expected?: ExpectedConfig<"min">;
  message?: MessageConfig<"min">;
}>>;
```

#### minLength

```ts
minLength: Required<Readonly<{
  actual?: ActualConfig<"minLength">;
  description?: DescriptionConfig<"minLength">;
  expected?: ExpectedConfig<"minLength">;
  message?: MessageConfig<"minLength">;
}>>;
```

#### morph

```ts
morph: Required<Readonly<{
  description?: DescriptionConfig<"morph">;
}>>;
```

#### mutatesInput

```ts
readonly mutatesInput: MutatesInput;
```

#### notEqual

```ts
notEqual: Required<Readonly<{
  actual?: ActualConfig<"notEqual">;
  description?: DescriptionConfig<"notEqual">;
  expected?: ExpectedConfig<"notEqual">;
  message?: MessageConfig<"notEqual">;
}>>;
```

#### notEqualLength

```ts
notEqualLength: Required<Readonly<{
  actual?: ActualConfig<"notEqualLength">;
  description?: DescriptionConfig<"notEqualLength">;
  expected?: ExpectedConfig<"notEqualLength">;
  message?: MessageConfig<"notEqualLength">;
}>>;
```

#### numberAllowsInfinity

```ts
readonly numberAllowsInfinity: boolean;
```

#### numberAllowsNaN

```ts
readonly numberAllowsNaN: boolean;
```

#### onFail

```ts
readonly onFail: 
  | Handler<unknown>
  | null;
```

#### onUndeclaredKey

```ts
readonly onUndeclaredKey: UndeclaredKeyBehavior;
```

#### optional

```ts
optional: Required<Readonly<{
  description?: DescriptionConfig<"optional">;
}>>;
```

#### pattern

```ts
pattern: Required<Readonly<{
  actual?: ActualConfig<"pattern">;
  description?: DescriptionConfig<"pattern">;
  expected?: ExpectedConfig<"pattern">;
  message?: MessageConfig<"pattern">;
}>>;
```

#### predicate

```ts
predicate: Required<Readonly<{
  actual?: ActualConfig<"predicate">;
  description?: DescriptionConfig<"predicate">;
  expected?: ExpectedConfig<"predicate">;
  message?: MessageConfig<"predicate">;
}>>;
```

#### proto

```ts
proto: Required<Readonly<{
  actual?: ActualConfig<"proto">;
  description?: DescriptionConfig<"proto">;
  expected?: ExpectedConfig<"proto">;
  message?: MessageConfig<"proto">;
}>>;
```

#### required

```ts
required: Required<Readonly<{
  actual?: ActualConfig<"required">;
  description?: DescriptionConfig<"required">;
  expected?: ExpectedConfig<"required">;
  message?: MessageConfig<"required">;
}>>;
```

#### sequence

```ts
sequence: Required<Readonly<{
  description?: DescriptionConfig<"sequence">;
}>>;
```

#### structure

```ts
structure: Required<Readonly<{
  description?: DescriptionConfig<"structure">;
}>>;
```

#### toJsonSchema

```ts
readonly toJsonSchema: Context;
```

#### undeclared

```ts
readonly undeclared: Readonly<ErrorConfig<"undeclared">>;
```

#### union

```ts
union: Required<Readonly<{
  actual?: ActualConfig<"union">;
  description?: DescriptionConfig<"union">;
  expected?: ExpectedConfig<"union">;
  message?: MessageConfig<"union">;
}>>;
```

#### unit

```ts
unit: Required<Readonly<{
  actual?: ActualConfig<"unit">;
  description?: DescriptionConfig<"unit">;
  expected?: ExpectedConfig<"unit">;
  message?: MessageConfig<"unit">;
}>>;
```

***

### \[localeKey\]

```ts
[localeKey]: Resolved<KeywordPhraseAlias> | undefined;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L47)

***

### \[writtenKey\]

```ts
[writtenKey]: number;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L46)

## Accessors

###  arkKind

#### Get Signature

```ts
get " arkKind"(): "errors";
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L52)

##### Returns

`"errors"`

***

### count

#### Get Signature

```ts
get count(): number;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/issues.d.ts:111](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/issues.d.ts#L111)

The number of issues.

##### Returns

`number`

#### Inherited from

`BaseArkErrors.count`

***

### issues

#### Get Signature

```ts
get issues(): readonly ArkError<ArkErrorCode>[];
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L57)

Each error, in the order it was added, with its text written in the
locale selected when they were first read.

##### Returns

readonly `ArkError`\<`ArkErrorCode`\>[]

#### Overrides

`BaseArkErrors.issues`

***

### summary

#### Get Signature

```ts
get summary(): string;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L70)

A human-readable summary of all errors.

##### Returns

`string`

#### Overrides

`BaseArkErrors.summary`

## Methods

### \[iterator\]()

```ts
[iterator](): IterableIterator<ArkError<ArkErrorCode>>;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/issues.d.ts:183](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/issues.d.ts#L183)

Each issue, as `issues` holds them.

#### Returns

`IterableIterator`\<`ArkError`\<`ArkErrorCode`\>\>

#### Inherited from

`BaseArkErrors.[iterator]`

***

### summaryIn()

```ts
summaryIn(locale?): string;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L79)

The summary in `locale`, or as configured without one.

#### Parameters

##### locale?

`Locale`\<`string`\>

#### Returns

`string`

#### Overrides

`BaseArkErrors.summaryIn`

***

### throw()

```ts
throw(): never;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/issues.d.ts:174](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/issues.d.ts#L174)

Throw a TraversalError based on these errors.

#### Returns

`never`

#### Inherited from

`BaseArkErrors.throw`

***

### toJSON()

```ts
toJSON(): JsonArray;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/errors.d.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/errors.d.ts#L75)

Each error's JSON: what it says and where, without its data or any other
value only JavaScript holds, like its Type's `meta`.

#### Returns

`JsonArray`

#### Overrides

`BaseArkErrors.toJSON`

***

### toString()

```ts
toString(): string;
```

Defined in: [node\_modules/.pnpm/arktype@3.0.5/node\_modules/arktype/out/\_internal/schema/shared/issues.d.ts:179](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/node_modules/.pnpm/arktype@3.0.5/node_modules/arktype/out/_internal/schema/shared/issues.d.ts#L179)

Returns a string representation of an object.

#### Returns

`string`

#### Inherited from

`BaseArkErrors.toString`
