# Interface: UsageOptions

Defined in: [packages/providers/src/types.ts:327](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L327)

Options that tune usage checks.

## Properties

### propertyNamespaces?

```ts
propertyNamespaces?: readonly string[];
```

Defined in: [packages/providers/src/types.ts:333](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L333)

The project's own custom-property namespaces, from `ruleOptions.propertyNamespaces`. A
`var(--name)` in one of them that isn't a declared custom property is flagged as unknown.
Properties outside them, such as external tokens, are never flagged.
