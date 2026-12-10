# Class: CssDocConfigFile

Defined in: [packages/config/src/CssDocConfigFile.ts:187](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L187)

A loaded `cssdoc.json` (plus the files it `extends`), ready to configure a parser.

## Properties

### extendsFiles

```ts
readonly extendsFiles: readonly CssDocConfigFile[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:201](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L201)

The resolved files this one `extends`, in declaration order.

***

### fileNotFound

```ts
readonly fileNotFound: boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:191](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L191)

Whether the file was absent.

***

### filePath

```ts
readonly filePath: string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:189](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L189)

The absolute path the file was loaded from (or would be, when not found).

***

### globalPrecedence

```ts
readonly globalPrecedence: "base" | "global";
```

Defined in: [packages/config/src/CssDocConfigFile.ts:235](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L235)

The precedence model when multiple records define the same modifier (with at least one marked
`@global`): `"base"` (explicit modifiers override global; default) or `"global"` (global overrides).
Merged across the `extends` chain (this file wins). Passed to `@cssdoc/index` for validation.

***

### inlineComments?

```ts
readonly inlineComments?: InlineCommentMode;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:205](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L205)

How inline `/* … */` comments combine with tag prose, if declared by this file.

***

### messages

```ts
readonly messages: readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:193](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L193)

Parse/validation/resolution messages collected while loading (this file only).

***

### modifierConvention?

```ts
readonly modifierConvention?: ModifierConventionInput;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:203](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L203)

The modifier convention declared by this file, if any.

***

### naming

```ts
readonly naming: Readonly<NamingOverride>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:224](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L224)

The name-case conventions, merged across the `extends` chain (this file wins). Pass to
`resolveNaming` in `@cssdoc/providers`.

***

### noStandardTags

```ts
readonly noStandardTags: boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:195](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L195)

Whether the file disables the standard tags.

***

### providers

```ts
readonly providers: readonly ProviderRef[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:210](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L210)

Upstream cssdoc providers this file consumes (this file's own — NOT inherited via `extends`, which
carries configuration, not components). Resolve with [resolveProviders](../functions/resolveProviders.md).

***

### render

```ts
readonly render: Readonly<RenderConfig>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:240](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L240)

Presentation options merged across the `extends` chain (this file wins). Hosts read these as
defaults; explicit options still override. Not part of the parser `CssDocConfiguration`.

***

### ruleOptions

```ts
readonly ruleOptions: Readonly<RuleOptionsConfig>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:219](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L219)

Rule behavior policy options, merged across `extends` (this file wins).

***

### ruleOverrides

```ts
readonly ruleOverrides: readonly ResolvedRuleOverrideBlock[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:217](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L217)

Per-glob rule overrides, merged across `extends` before this file's overrides.

***

### ruleSeverities

```ts
readonly ruleSeverities: Readonly<Record<string, RuleSeverityOverride>>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:215](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L215)

The per-rule severity overrides, merged across the `extends` chain (this file wins). Not the
resolved severities — pass these to `resolveRuleSeverities` in `@cssdoc/providers`.

***

### structureIgnore

```ts
readonly structureIgnore: readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:229](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L229)

Class names exempt from the `structure-unknown-selector` rule, merged (union) across the `extends`
chain. Pass to `lintModel` in `@cssdoc/providers`.

***

### supportForTags

```ts
readonly supportForTags: ReadonlyMap<string, boolean>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L199)

Per-tag support overrides declared by this file.

***

### tagDefinitions

```ts
readonly tagDefinitions: readonly CssDocTagDefinition[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L197)

The custom tag definitions declared by this file.

## Accessors

### hasErrors

#### Get Signature

```ts
get hasErrors(): boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:291](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L291)

Whether this file — or any file it extends — reported an error.

##### Returns

`boolean`

## Methods

### configureParser()

```ts
configureParser(configuration): void;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:311](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L311)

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

Defined in: [packages/config/src/CssDocConfigFile.ts:296](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L296)

A newline-joined summary of every message from this file and its `extends` chain.

#### Returns

`string`

***

### ruleSeveritiesForFile()

```ts
ruleSeveritiesForFile(filePath): Record<string, RuleSeverityOverride>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:344](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L344)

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

Defined in: [packages/config/src/CssDocConfigFile.ts:334](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L334)

Build a [CssDocConfiguration](../../core/classes/CssDocConfiguration.md) from this file. Convenience for the common case.

#### Returns

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

A fresh configuration with this file applied.

***

### loadFile()

```ts
static loadFile(filePath): CssDocConfigFile;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:364](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L364)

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

Defined in: [packages/config/src/CssDocConfigFile.ts:374](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L374)

Find and load the nearest `cssdoc.json`, walking upward from `folderPath` to the filesystem root.

#### Parameters

##### folderPath

`string`

The folder to start from.

#### Returns

`CssDocConfigFile`

The nearest config file, or a `fileNotFound` instance rooted at `folderPath`.
