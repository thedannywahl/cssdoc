# Interface: FailingRuleFixture

Defined in: [packages/rules/src/types.ts:39](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L39)

An example input that triggers a rule.

## Extends

- [`RuleFixture`](RuleFixture.md)

## Properties

### config?

```ts
config?: Record<string, unknown>;
```

Defined in: [packages/rules/src/types.ts:33](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L33)

Configuration overrides for this example.

#### Inherited from

[`RuleFixture`](RuleFixture.md).[`config`](RuleFixture.md#config)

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

#### Inherited from

[`RuleFixture`](RuleFixture.md).[`consumer`](RuleFixture.md#consumer)

***

### css

```ts
css: string;
```

Defined in: [packages/rules/src/types.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L29)

Stylesheet under test.

#### Inherited from

[`RuleFixture`](RuleFixture.md).[`css`](RuleFixture.md#css)

***

### expect?

```ts
expect?: object;
```

Defined in: [packages/rules/src/types.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L43)

Optional diagnostic constraints.

#### count?

```ts
count?: number;
```

#### tag?

```ts
tag?: string;
```

***

### note?

```ts
note?: string;
```

Defined in: [packages/rules/src/types.ts:35](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L35)

Optional explanatory prose.

#### Inherited from

[`RuleFixture`](RuleFixture.md).[`note`](RuleFixture.md#note)

***

### reason

```ts
reason: string;
```

Defined in: [packages/rules/src/types.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L41)

Why this input fails.
