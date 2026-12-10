# Interface: LintPolicySource

Defined in: [packages/lint-core/src/index.ts:197](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L197)

Configuration-file operations needed to resolve lint policy without depending on its loader.

## Properties

### lintPolicyForFile

```ts
lintPolicyForFile: (filePath) => object;
```

Defined in: [packages/lint-core/src/index.ts:211](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L211)

Effective rule and naming policy for a source file.

#### Parameters

##### filePath

`string`

#### Returns

`object`

##### naming

```ts
naming: NamingRules;
```

##### ruleOptions

```ts
ruleOptions: RuleOptions;
```

***

### membership

```ts
readonly membership: object;
```

Defined in: [packages/lint-core/src/index.ts:207](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L207)

Project membership policy.

#### conflicts?

```ts
conflicts?: "unresolved" | "prefer-child" | "prefer-unique-parent";
```

#### reciprocity?

```ts
reciprocity?: "infer" | "require";
```

***

### naming

```ts
readonly naming: Readonly<NamingRules>;
```

Defined in: [packages/lint-core/src/index.ts:205](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L205)

Global naming policies.

***

### ruleOptions

```ts
readonly ruleOptions: Readonly<RuleOptions>;
```

Defined in: [packages/lint-core/src/index.ts:203](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L203)

Global rule behavior options.

***

### ruleSeverities

```ts
readonly ruleSeverities: Readonly<Record<string, RuleSeverity>>;
```

Defined in: [packages/lint-core/src/index.ts:201](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L201)

Global explicit rule severities.

***

### ruleSeveritiesByTagForFile

```ts
ruleSeveritiesByTagForFile: (filePath?, hostRules?) => Record<string, Record<string, RuleSeverity>>;
```

Defined in: [packages/lint-core/src/index.ts:213](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L213)

Effective tag severities, with host rule severities taking precedence.

#### Parameters

##### filePath?

`string`

##### hostRules?

`Readonly`\<`Record`\<`string`, [`RuleSeverity`](../../core/type-aliases/RuleSeverity.md) \| `undefined`\>\>

#### Returns

`Record`\<`string`, `Record`\<`string`, [`RuleSeverity`](../../core/type-aliases/RuleSeverity.md)\>\>

***

### ruleSeveritiesForFile

```ts
ruleSeveritiesForFile: (filePath) => Record<string, RuleSeverity>;
```

Defined in: [packages/lint-core/src/index.ts:209](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L209)

Effective rule severities for a source file.

#### Parameters

##### filePath

`string`

#### Returns

`Record`\<`string`, [`RuleSeverity`](../../core/type-aliases/RuleSeverity.md)\>

***

### toConfiguration

```ts
toConfiguration: () => CssDocConfiguration;
```

Defined in: [packages/lint-core/src/index.ts:199](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L199)

Parser and tag configuration.

#### Returns

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)
