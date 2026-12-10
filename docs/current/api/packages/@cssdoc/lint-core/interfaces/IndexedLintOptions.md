# Interface: IndexedLintOptions

Defined in: [packages/lint-core/src/index.ts:121](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L121)

Inputs for linting an already indexed source with resolved host policy.

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/lint-core/src/index.ts:125](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L125)

Effective tag definitions used to validate directive scopes.

***

### index

```ts
index: CssDocIndex;
```

Defined in: [packages/lint-core/src/index.ts:123](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L123)

Source-local index used for authoring diagnostics.

***

### naming

```ts
naming: ResolvedNaming;
```

Defined in: [packages/lint-core/src/index.ts:131](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L131)

Effective naming policy.

***

### parse?

```ts
parse?: CssParse;
```

Defined in: [packages/lint-core/src/index.ts:143](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L143)

Parser used for the indexed CSS.

***

### providerScopeComplete?

```ts
providerScopeComplete?: boolean;
```

Defined in: [packages/lint-core/src/index.ts:141](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L141)

Whether all configured providers loaded successfully.

***

### referenceLookup?

```ts
referenceLookup?: ReferenceLookup;
```

Defined in: [packages/lint-core/src/index.ts:139](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L139)

Explicit project and provider lookup scopes.

***

### ruleOptions?

```ts
ruleOptions?: RuleOptions;
```

Defined in: [packages/lint-core/src/index.ts:135](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L135)

Effective rule behavior.

***

### ruleSeveritiesByTag?

```ts
ruleSeveritiesByTag?: Readonly<Record<string, Readonly<Record<string, RuleSeverity | undefined>>>>;
```

Defined in: [packages/lint-core/src/index.ts:137](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L137)

Tag-specific severity settings.

***

### severities

```ts
severities: RuleSeverities;
```

Defined in: [packages/lint-core/src/index.ts:129](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L129)

Effective rule severities, including explicit-rule metadata.

***

### siblingIndex

```ts
siblingIndex: CssDocIndex;
```

Defined in: [packages/lint-core/src/index.ts:127](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L127)

Project and provider records visible to relationship checks.

***

### structureIgnore?

```ts
structureIgnore?: readonly string[];
```

Defined in: [packages/lint-core/src/index.ts:133](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L133)

Optional ignored structure selectors.

***

### valueSites?

```ts
valueSites?: CssValueSites;
```

Defined in: [packages/lint-core/src/index.ts:145](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L145)

Precomputed value sites for the same source and parser as the index.
