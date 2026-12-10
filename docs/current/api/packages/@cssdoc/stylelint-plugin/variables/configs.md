# Variable: configs

```ts
const configs: object;
```

Defined in: [plugins/stylelint/src/index.ts:155](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/stylelint/src/index.ts#L155)

A ready-to-spread config that enables the rule.

## Type Declaration

### recommended

```ts
readonly recommended: object;
```

Enable the cssdoc rule using its default options.

#### recommended.plugins

```ts
readonly plugins: readonly string[];
```

Plugin modules Stylelint loads.

#### recommended.rules

```ts
readonly rules: Partial<Record<string, boolean>>;
```

Rules enabled by this configuration.
