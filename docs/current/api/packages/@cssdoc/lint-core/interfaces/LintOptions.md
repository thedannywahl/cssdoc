# Interface: LintOptions

Defined in: [packages/lint-core/src/index.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L82)

Options for [lintCssDocs](../functions/lintCssDocs.md).

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/lint-core/src/index.ts:84](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L84)

The tag configuration to parse with (custom tags, etc.).

***

### currentSourceKey?

```ts
currentSourceKey?: string;
```

Defined in: [packages/lint-core/src/index.ts:113](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L113)

Portable project key of this source, when the lookup includes it.

***

### membership?

```ts
membership?: object;
```

Defined in: [packages/lint-core/src/index.ts:97](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L97)

Membership claim conflict and reciprocity policies.

#### conflicts?

```ts
conflicts?: "unresolved" | "prefer-child" | "prefer-unique-parent";
```

#### reciprocity?

```ts
reciprocity?: "infer" | "require";
```

***

### modifierConvention?

```ts
modifierConvention?: ModifierConventionInput;
```

Defined in: [packages/lint-core/src/index.ts:86](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L86)

The modifier convention (BEM by default; `rscss`, `bare`, or a custom object).

***

### naming?

```ts
naming?: NamingRules;
```

Defined in: [packages/lint-core/src/index.ts:99](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L99)

Name-case conventions to enforce (`component`/`part`); drives the `*-name-case` rules.

***

### parse?

```ts
parse?: CssParse;
```

Defined in: [packages/lint-core/src/index.ts:117](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L117)

The PostCSS parser (inject a dialect parser for `.scss`/`.less`; default `postcss.parse`).

***

### providerEntries?

```ts
providerEntries?: readonly CssDocEntry[];
```

Defined in: [packages/lint-core/src/index.ts:107](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L107)

Components from upstream `providers` this scope consumes — added to the sibling set so a consumer
stylesheet can compose them without a false `structure-unknown-selector`. Resolve via
`resolveProviders` in `@cssdoc/config`.

***

### referenceLookup?

```ts
referenceLookup?: ReferenceLookup;
```

Defined in: [packages/lint-core/src/index.ts:111](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L111)

Explicit project and provider scopes for documentation inheritance diagnostics.

***

### referenceScopeComplete?

```ts
referenceScopeComplete?: boolean;
```

Defined in: [packages/lint-core/src/index.ts:115](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L115)

Whether the implicit source-local reference scope is complete; defaults to true.

***

### ruleOptions?

```ts
ruleOptions?: RuleOptions;
```

Defined in: [packages/lint-core/src/index.ts:95](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L95)

Rule-specific behavior options.

***

### rules?

```ts
rules?: Partial<Record<AuthorRuleId, RuleSeverity>>;
```

Defined in: [packages/lint-core/src/index.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L91)

Per-rule severity (`off`/`warn`/`error`). Rules default to `warn`, except `missing-summary`,
which defaults to `off`.

***

### ruleSeveritiesByTag?

```ts
ruleSeveritiesByTag?: Readonly<Record<string, Readonly<Record<string, RuleSeverity | undefined>>>>;
```

Defined in: [packages/lint-core/src/index.ts:93](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L93)

Tag-scoped rule severities from the resolved cssdoc configuration.

***

### siblingEntries?

```ts
siblingEntries?: readonly CssDocEntry[];
```

Defined in: [packages/lint-core/src/index.ts:109](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L109)

Other project records visible to relationship checks.

***

### structureIgnore?

```ts
structureIgnore?: readonly string[];
```

Defined in: [packages/lint-core/src/index.ts:101](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L101)

Class names exempt from the `structure-unknown-selector` rule (literal names or `*` globs).
