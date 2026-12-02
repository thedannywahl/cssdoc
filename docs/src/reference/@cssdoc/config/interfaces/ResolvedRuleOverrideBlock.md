# Interface: ResolvedRuleOverrideBlock

Defined in: [packages/config/src/CssDocConfigFile.ts:37](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L37)

A loaded per-glob rule override block, with globs normalized to this file's directory.

## Properties

### basePath

```ts
basePath: string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:43](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L43)

Directory against which the globs are resolved.

***

### files

```ts
files: readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:39](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L39)

File globs normalized to an array.

***

### rules

```ts
rules: Readonly<Record<string, RuleSeverityOverride>>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:41](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L41)

Per-rule severities applied to matching files.
