# Interface: LintOptions

Defined in: [packages/lint-core/src/index.ts:115](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L115)

Options for [lintCssDocs](../functions/lintCssDocs.md).

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/lint-core/src/index.ts:117](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L117)

The tag configuration to parse with (custom tags, etc.).

***

### modifierConvention?

```ts
modifierConvention?: ModifierConventionInput;
```

Defined in: [packages/lint-core/src/index.ts:119](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L119)

The modifier convention (BEM by default; `rscss`, `bare`, or a custom object).

***

### naming?

```ts
naming?: NamingRules;
```

Defined in: [packages/lint-core/src/index.ts:127](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L127)

Name-case conventions to enforce (`component`/`part`); drives the `*-name-case` rules.

***

### parse?

```ts
parse?: CssParse;
```

Defined in: [packages/lint-core/src/index.ts:137](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L137)

The PostCSS parser (inject a dialect parser for `.scss`/`.less`; default `postcss.parse`).

***

### providerEntries?

```ts
providerEntries?: readonly CssDocEntry[];
```

Defined in: [packages/lint-core/src/index.ts:135](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L135)

Components from upstream `providers` this scope consumes — added to the sibling set so a consumer
stylesheet can compose them without a false `structure-unknown-selector`. Resolve via
`resolveProviders` in `@cssdoc/config`.

***

### rules?

```ts
rules?: Partial<Record<RuleName, boolean | RuleSeverity>>;
```

Defined in: [packages/lint-core/src/index.ts:125](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L125)

Per-rule severity (`off`/`warn`/`error`). A `boolean` is accepted for back-compat (`false` → off,
`true` → the rule's default). Rules default to `warn`, except `missing-summary`, which defaults to
`off`.

***

### structureIgnore?

```ts
structureIgnore?: readonly string[];
```

Defined in: [packages/lint-core/src/index.ts:129](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L129)

Class names exempt from the `structure-unknown-selector` rule (literal names or `*` globs).
