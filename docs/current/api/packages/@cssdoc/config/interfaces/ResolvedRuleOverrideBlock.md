# Interface: ResolvedRuleOverrideBlock

Defined in: [packages/config/src/config/types.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L70)

A loaded per-glob rule override block, with globs normalized to this file's directory.

## Properties

### basePath

```ts
basePath: string;
```

Defined in: [packages/config/src/config/types.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L82)

Directory against which the globs are resolved.

***

### files

```ts
files: readonly string[];
```

Defined in: [packages/config/src/config/types.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L72)

File globs normalized to an array.

***

### naming?

```ts
naming?: AuthoredNamingOverride | null;
```

Defined in: [packages/config/src/config/types.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L80)

Authored naming conventions or resets applied to matching files.

***

### ruleOptions?

```ts
ruleOptions?: AuthoredRuleOptionsConfig | null;
```

Defined in: [packages/config/src/config/types.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L78)

Authored rule policy options or resets applied to matching files.

***

### rules

```ts
rules: AuthoredRuleSeverities;
```

Defined in: [packages/config/src/config/types.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L74)

Authored general per-rule severities or resets applied to matching files.

***

### ruleSeveritiesByTag?

```ts
ruleSeveritiesByTag?: AuthoredRuleSeveritiesByTag;
```

Defined in: [packages/config/src/config/types.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L76)

Authored per-tag rule severities or resets applied to matching files.
