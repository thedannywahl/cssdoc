# Class: CssDocConfigFile

Defined in: [packages/config/src/CssDocConfigFile.ts:169](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L169)

A loaded `cssdoc.json` (plus the files it `extends`), ready to configure a parser.

## Properties

### extendsFiles

```ts
readonly extendsFiles: readonly CssDocConfigFile[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L183)

The resolved files this one `extends`, in declaration order.

***

### fileNotFound

```ts
readonly fileNotFound: boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:173](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L173)

Whether the file was absent.

***

### filePath

```ts
readonly filePath: string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:171](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L171)

The absolute path the file was loaded from (or would be, when not found).

***

### globalPrecedence

```ts
readonly globalPrecedence: "base" | "global";
```

Defined in: [packages/config/src/CssDocConfigFile.ts:217](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L217)

The precedence model when multiple records define the same modifier (with at least one marked
`@global`): `"base"` (explicit modifiers override global; default) or `"global"` (global overrides).
Merged across the `extends` chain (this file wins). Passed to `@cssdoc/index` for validation.

***

### inlineComments?

```ts
readonly inlineComments?: InlineCommentMode;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:187](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L187)

How inline `/* … */` comments combine with tag prose, if declared by this file.

***

### messages

```ts
readonly messages: readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:175](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L175)

Parse/validation/resolution messages collected while loading (this file only).

***

### modifierConvention?

```ts
readonly modifierConvention?: ModifierConventionInput;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:185](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L185)

The modifier convention declared by this file, if any.

***

### naming

```ts
readonly naming: Readonly<NamingOverride>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:206](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L206)

The name-case conventions, merged across the `extends` chain (this file wins). Pass to
`resolveNaming` in `@cssdoc/providers`.

***

### noStandardTags

```ts
readonly noStandardTags: boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:177](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L177)

Whether the file disables the standard tags.

***

### providers

```ts
readonly providers: readonly ProviderRef[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:192](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L192)

Upstream cssdoc providers this file consumes (this file's own — NOT inherited via `extends`, which
carries configuration, not components). Resolve with [resolveProviders](../functions/resolveProviders.md).

***

### render

```ts
readonly render: Readonly<RenderConfig>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:222](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L222)

Presentation options merged across the `extends` chain (this file wins). Hosts read these as
defaults; explicit options still override. Not part of the parser `CssDocConfiguration`.

***

### ruleOptions

```ts
readonly ruleOptions: Readonly<RuleOptionsConfig>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:201](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L201)

Rule behavior policy options, merged across `extends` (this file wins).

***

### ruleOverrides

```ts
readonly ruleOverrides: readonly ResolvedRuleOverrideBlock[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L199)

Per-glob rule overrides, merged across `extends` before this file's overrides.

***

### ruleSeverities

```ts
readonly ruleSeverities: Readonly<Record<string, RuleSeverityOverride>>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L197)

The per-rule severity overrides, merged across the `extends` chain (this file wins). Not the
resolved severities — pass these to `resolveRuleSeverities` in `@cssdoc/providers`.

***

### structureIgnore

```ts
readonly structureIgnore: readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:211](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L211)

Class names exempt from the `structure-unknown-selector` rule, merged (union) across the `extends`
chain. Pass to `lintModel` in `@cssdoc/providers`.

***

### supportForTags

```ts
readonly supportForTags: ReadonlyMap<string, boolean>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:181](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L181)

Per-tag support overrides declared by this file.

***

### tagDefinitions

```ts
readonly tagDefinitions: readonly CssDocTagDefinition[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:179](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L179)

The custom tag definitions declared by this file.

## Accessors

### hasErrors

#### Get Signature

```ts
get hasErrors(): boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:273](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L273)

Whether this file — or any file it extends — reported an error.

##### Returns

`boolean`

## Methods

### configureParser()

```ts
configureParser(configuration): void;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:293](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L293)

Apply this file (and its `extends` chain) onto a [CssDocConfiguration](../../core/classes/CssDocConfiguration.md). Extended files are
applied first so this file's settings win.

#### Parameters

##### configuration

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

The configuration to mutate.

#### Returns

`void`

***

### getErrorSummary()

```ts
getErrorSummary(): string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:278](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L278)

A newline-joined summary of every message from this file and its `extends` chain.

#### Returns

`string`

***

### ruleSeveritiesForFile()

```ts
ruleSeveritiesForFile(filePath): Record<string, RuleSeverityOverride>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:326](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L326)

Return this config's rule severities with every matching `overrides` block applied for a file.
Override globs are relative to the config file where the block was authored; later matches win.

#### Parameters

##### filePath

`string`

#### Returns

`Record`\<`string`, `RuleSeverityOverride`\>

***

### toConfiguration()

```ts
toConfiguration(): CssDocConfiguration;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:316](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L316)

Build a [CssDocConfiguration](../../core/classes/CssDocConfiguration.md) from this file. Convenience for the common case.

#### Returns

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

A fresh configuration with this file applied.

***

### loadFile()

```ts
static loadFile(filePath): CssDocConfigFile;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:346](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L346)

Load a `cssdoc.json` from an exact path. Missing files yield a `fileNotFound` instance (not an
error); malformed ones collect messages.

#### Parameters

##### filePath

`string`

The config file path (resolved to absolute).

#### Returns

`CssDocConfigFile`

The loaded config file.

***

### loadForFolder()

```ts
static loadForFolder(folderPath): CssDocConfigFile;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:356](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L356)

Find and load the nearest `cssdoc.json`, walking upward from `folderPath` to the filesystem root.

#### Parameters

##### folderPath

`string`

The folder to start from.

#### Returns

`CssDocConfigFile`

The nearest config file, or a `fileNotFound` instance rooted at `folderPath`.
