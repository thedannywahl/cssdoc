# Interface: CssValueSites

Defined in: [packages/index/src/index.ts:129](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L129)

The value sites a stylesheet contains: custom-property assignments and `var(--…)` references.

## Properties

### assignments

```ts
assignments: PropertyAssignment[];
```

Defined in: [packages/index/src/index.ts:131](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L131)

Custom-property declarations found in the source.

***

### usages

```ts
usages: PropertyUsage[];
```

Defined in: [packages/index/src/index.ts:133](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L133)

Custom-property references found in declaration values.
