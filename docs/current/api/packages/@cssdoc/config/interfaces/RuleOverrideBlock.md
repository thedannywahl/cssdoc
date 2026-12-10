# Interface: RuleOverrideBlock

Defined in: [packages/config/src/config/types.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L57)

A per-glob rule override block, as spelled in `cssdoc.json`.

## Properties

### files

```ts
files: string | readonly string[];
```

Defined in: [packages/config/src/config/types.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L59)

File globs matched relative to the config file.

***

### naming?

```ts
naming?: AuthoredNamingOverride | null;
```

Defined in: [packages/config/src/config/types.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L67)

Naming conventions or resets applied to matching files.

***

### ruleOptions?

```ts
ruleOptions?: AuthoredRuleOptionsConfig | null;
```

Defined in: [packages/config/src/config/types.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L65)

Rule policy options or resets applied to matching files.

***

### rules?

```ts
rules?: AuthoredRuleSeverities;
```

Defined in: [packages/config/src/config/types.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L61)

General per-rule severities or resets applied to matching files.

***

### ruleSeveritiesByTag?

```ts
ruleSeveritiesByTag?: AuthoredRuleSeveritiesByTag;
```

Defined in: [packages/config/src/config/types.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L63)

Per-tag rule severities or resets applied to matching files.
