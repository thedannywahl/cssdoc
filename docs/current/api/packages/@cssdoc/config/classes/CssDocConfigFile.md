# Class: CssDocConfigFile

Defined in: [packages/config/src/CssDocConfigFile.ts:403](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L403)

A loaded `cssdoc.json` (plus the files it `extends`), ready to configure a parser.

## Properties

### extendsFiles

```ts
readonly extendsFiles: readonly CssDocConfigFile[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:419](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L419)

The resolved files this one `extends`, in declaration order.

***

### fileNotFound

```ts
readonly fileNotFound: boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:407](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L407)

Whether the file was absent.

***

### filePath

```ts
readonly filePath: string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:405](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L405)

The absolute path the file was loaded from (or would be, when not found).

***

### globalPrecedence

```ts
readonly globalPrecedence: "base" | "global";
```

Defined in: [packages/config/src/CssDocConfigFile.ts:458](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L458)

The precedence model when multiple records define the same modifier (with at least one marked
`@global`): `"base"` (explicit modifiers override global; default) or `"global"` (global overrides).
Merged across the `extends` chain (this file wins). Passed to `@cssdoc/index` for validation.

***

### inheritance

```ts
readonly inheritance: InheritanceConfig;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:431](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L431)

Explicit prose inheritance policies, merged across `extends`.

***

### inlineComments?

```ts
readonly inlineComments?: 
  | InlineCommentMode
  | null;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:425](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L425)

How inline `/* … */` comments combine with tag prose, if declared by this file.

***

### membership

```ts
readonly membership: Readonly<MembershipConfig>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:433](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L433)

Membership conflict and reciprocity policies, merged across `extends`.

***

### messages

```ts
readonly messages: readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:409](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L409)

Parse/validation/resolution messages collected while loading (this file only).

***

### modifierConvention?

```ts
readonly modifierConvention?: 
  | ModifierConventionInput
  | null;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:423](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L423)

The modifier convention declared by this file, if any.

***

### naming

```ts
readonly naming: Readonly<NamingOverride>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:452](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L452)

The name-case conventions, merged across the `extends` chain (this file wins). Pass to
`resolveNaming` in `@cssdoc/providers`.

***

### noStandardTags?

```ts
readonly noStandardTags?: boolean | null;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:411](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L411)

Whether the file disables the standard tags.

***

### prose?

```ts
readonly prose?: ProseSettings | null;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:427](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L427)

Prose overrides declared by this file.

***

### providers

```ts
readonly providers: readonly ProviderRef[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:438](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L438)

Upstream cssdoc providers this file consumes (this file's own — NOT inherited via `extends`, which
carries configuration, not components). Resolve with [resolveProviders](../functions/resolveProviders.md).

***

### remarks?

```ts
readonly remarks?: RemarksSettings | null;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:429](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L429)

Remark-kind policies declared by this file.

***

### render

```ts
readonly render: Readonly<RenderConfig>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:466](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L466)

Presentation options merged across the `extends` chain (this file wins). Hosts read these as
defaults; explicit options still override. Not part of the parser `CssDocConfiguration`.

***

### ruleOptions

```ts
readonly ruleOptions: Readonly<RuleOptionsConfig>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:447](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L447)

Rule behavior policy options, merged across `extends` (this file wins).

***

### ruleOverrides

```ts
readonly ruleOverrides: readonly ResolvedRuleOverrideBlock[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:445](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L445)

Per-glob rule overrides, merged across `extends` before this file's overrides.

***

### ruleSeverities

```ts
readonly ruleSeverities: Readonly<Record<string, RuleSeverityOverride>>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:443](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L443)

The per-rule severity overrides, merged across the `extends` chain (this file wins). Not the
resolved severities — pass these to `resolveRuleSeverities` in `@cssdoc/providers`.

***

### sources

```ts
readonly sources: readonly string[] | undefined;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:421](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L421)

Source globs relative to this config's directory, or undefined for default discovery.

***

### stages?

```ts
readonly stages?: AuthoredStages;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:417](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L417)

Release-stage vocabulary operations declared by this file.

***

### supportForTags

```ts
readonly supportForTags: ReadonlyMap<string, boolean | null> | null;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:415](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L415)

Per-tag support overrides declared by this file.

***

### tagDefinitions

```ts
readonly tagDefinitions: readonly CssDocTagDefinition[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:413](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L413)

The custom tag definitions declared by this file.

## Accessors

### hasErrors

#### Get Signature

```ts
get hasErrors(): boolean;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:527](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L527)

Whether this file — or any file it extends — reported an error.

##### Returns

`boolean`

## Methods

### configureParser()

```ts
configureParser(configuration): void;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:551](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L551)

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

Defined in: [packages/config/src/CssDocConfigFile.ts:532](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L532)

A newline-joined summary of every message from this file and its `extends` chain.

#### Returns

`string`

***

### lintPolicyForFile()

```ts
lintPolicyForFile(filePath): object;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:594](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L594)

Resolve naming and rule policies for a file in config-layer and override declaration order.

#### Parameters

##### filePath

`string`

Path of the file being linted.

#### Returns

`object`

The effective lint-only policies.

##### naming

```ts
naming: NamingOverride;
```

##### ruleOptions

```ts
ruleOptions: RuleOptionsConfig;
```

***

### ruleSeveritiesByTagForFile()

```ts
ruleSeveritiesByTagForFile(filePath?, hostRules?): Record<string, Record<string, RuleSeverityOverride>>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:616](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L616)

Return explicit tag-scoped rule severities for a file. Later general severities supersede earlier
tag-specific values; tag-specific values in the same layer then take precedence.

#### Parameters

##### filePath?

`string`

##### hostRules?

`Readonly`\<`Record`\<`string`, `RuleSeverityOverride` \| `undefined`\>\>

#### Returns

`Record`\<`string`, `Record`\<`string`, `RuleSeverityOverride`\>\>

***

### ruleSeveritiesForFile()

```ts
ruleSeveritiesForFile(filePath): Record<string, RuleSeverityOverride>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:572](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L572)

Return rule severities for a file, applying each layer's rules and matching overrides in order.
Override globs are relative to the config file where the block was authored; later layers win.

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

Defined in: [packages/config/src/CssDocConfigFile.ts:562](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L562)

Build a [CssDocConfiguration](../../core/classes/CssDocConfiguration.md) from this file. Convenience for the common case.

#### Returns

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

A fresh configuration with this file applied.

***

### loadFile()

```ts
static loadFile(filePath): CssDocConfigFile;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:649](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L649)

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

Defined in: [packages/config/src/CssDocConfigFile.ts:659](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/CssDocConfigFile.ts#L659)

Find and load the nearest `cssdoc.json`, walking upward from `folderPath` to the filesystem root.

#### Parameters

##### folderPath

`string`

The folder to start from.

#### Returns

`CssDocConfigFile`

The nearest config file, or a `fileNotFound` instance rooted at `folderPath`.
