# Interface: ScopeOccurrence

Defined in: [packages/index/src/model-types.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L80)

A CSS `@scope` enclosing rules owned by one record.

## Properties

### prelude

```ts
prelude: string;
```

Defined in: [packages/index/src/model-types.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L82)

Authored scope prelude, or an empty string when omitted.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:84](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L84)

Range of the CSS at-rule, when available.
