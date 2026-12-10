# Interface: ContainerOccurrence

Defined in: [packages/index/src/model-types.ts:96](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L96)

A CSS `@container` occurrence enclosing rules owned by one record.

## Properties

### prelude

```ts
prelude: string;
```

Defined in: [packages/index/src/model-types.ts:98](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L98)

Authored container prelude.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:100](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L100)

Range of the CSS at-rule, when available.
