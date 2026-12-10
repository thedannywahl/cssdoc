# Interface: CssValueSites

Defined in: [packages/index/src/model-types.ts:152](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L152)

The value sites a stylesheet contains: custom-property assignments and `var(--…)` references.

## Properties

### assignments

```ts
assignments: PropertyAssignment[];
```

Defined in: [packages/index/src/model-types.ts:154](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L154)

Custom-property declarations found in the source.

***

### usages

```ts
usages: PropertyUsage[];
```

Defined in: [packages/index/src/model-types.ts:156](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L156)

Custom-property references found in declaration values.
