# Interface: RuleOverrideBlock

Defined in: [packages/config/src/CssDocConfigFile.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L29)

A per-glob rule override block, as spelled in `cssdoc.json`.

## Properties

### files

```ts
files: string | readonly string[];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L31)

File globs matched relative to the config file.

***

### rules

```ts
rules: Record<string, RuleSeverityOverride>;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L33)

Per-rule severities applied to matching files.
