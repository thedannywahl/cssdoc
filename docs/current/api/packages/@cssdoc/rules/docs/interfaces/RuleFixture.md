# Interface: RuleFixture

Defined in: [packages/rules/src/types.ts:27](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L27)

One complete diagnostic scenario shared by rule tests and reference rendering.

The CSS provides documentation and selector evidence. Optional consumer markup exercises usage
checks; optional config supplies scenario-specific policy, and note explains context to readers.
Render all provided fields together: dropping config or consumer text can reverse the example's
meaning. This object is structured data, not an executable script or a published model snapshot.

## Extended by

- [`FailingRuleFixture`](FailingRuleFixture.md)

## Properties

### config?

```ts
config?: Record<string, unknown>;
```

Defined in: [packages/rules/src/types.ts:33](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L33)

Configuration overrides for this example.

***

### consumer?

```ts
consumer?: object;
```

Defined in: [packages/rules/src/types.ts:31](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L31)

Optional consumer source for usage rules.

#### language

```ts
language: "html" | "jsx" | "vue";
```

#### source

```ts
source: string;
```

***

### css

```ts
css: string;
```

Defined in: [packages/rules/src/types.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L29)

Stylesheet under test.

***

### note?

```ts
note?: string;
```

Defined in: [packages/rules/src/types.ts:35](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L35)

Optional explanatory prose.
