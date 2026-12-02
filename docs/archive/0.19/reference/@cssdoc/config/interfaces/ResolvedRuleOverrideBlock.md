# Interface: ResolvedRuleOverrideBlock

Defined in: [packages/config/src/CssDocConfigFile.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/config/src/CssDocConfigFile.ts#L35)

A loaded per-glob rule override block, with globs normalized to this file's directory.

## Properties

### basePath

```ts
basePath: string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:38](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/config/src/CssDocConfigFile.ts#L38)

***

### files

```ts
files: readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:36](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/config/src/CssDocConfigFile.ts#L36)

***

### rules

```ts
rules: Readonly<Record<string, RuleSeverityOverride>>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:37](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/config/src/CssDocConfigFile.ts#L37)
