# Interface: SupportsOccurrence

Defined in: [packages/index/src/model-types.ts:104](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L104)

A CSS `@supports` occurrence enclosing rules owned by one record.

## Properties

### prelude

```ts
prelude: string;
```

Defined in: [packages/index/src/model-types.ts:106](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L106)

Authored supports prelude.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:108](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L108)

Range of the CSS at-rule, when available.
