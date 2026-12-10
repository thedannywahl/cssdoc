# Interface: MediaOccurrence

Defined in: [packages/index/src/model-types.ts:88](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L88)

A CSS `@media` occurrence enclosing rules owned by one record.

## Properties

### prelude

```ts
prelude: string;
```

Defined in: [packages/index/src/model-types.ts:90](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L90)

Authored media prelude.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:92](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L92)

Range of the CSS at-rule, when available.
