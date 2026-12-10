# Interface: RuleDoc

Defined in: [packages/rules/src/types.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L61)

User-facing rule explanation and the executable examples that establish its behavior.

Documentation loaders consume this shape from `@cssdoc/rules/docs`. Keep a rule's explanation and
passing/failing scenarios here so generated reference pages, editors, and tests share one owner.
Descriptions are inline Markdown; fixture bodies are source text and must be rendered as code.

## Properties

### description

```ts
description: string;
```

Defined in: [packages/rules/src/types.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L63)

Inline Markdown explaining the rule.

***

### fixtures

```ts
fixtures: RuleFixtures;
```

Defined in: [packages/rules/src/types.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/src/types.ts#L65)

Inputs that do and do not trigger this rule.
