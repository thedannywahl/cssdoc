# Interface: RecordInfo

Defined in: [packages/index/src/index.ts:125](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L125)

One record in the index: its model entry plus source spans and the facts drift checks need.

## Properties

### authoredModifierLines

```ts
authoredModifierLines: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/index.ts:145](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L145)

The single-line span of each `@modifier` tag's own line in the doc comment, keyed by name.

***

### authoredModifiers

```ts
authoredModifiers: Set<string>;
```

Defined in: [packages/index/src/index.ts:136](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L136)

Modifier names authored via `@modifier` (used for drift detection).

***

### authoredPartLines

```ts
authoredPartLines: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/index.ts:147](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L147)

The single-line span of each `@part` tag's own line in the doc comment, keyed by name.

***

### authoredParts

```ts
authoredParts: Map<string, string>;
```

Defined in: [packages/index/src/index.ts:141](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L141)

Parts authored via `@part`, keyed by derived name → original CSS selector.
Class parts store `.${name}`; attribute/ID/:host parts store their full selector.

***

### authoredShadowParts

```ts
authoredShadowParts: Set<string>;
```

Defined in: [packages/index/src/index.ts:143](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L143)

Shadow-part names authored via `@csspart` (used for drift detection).

***

### docCommentSpan?

```ts
docCommentSpan?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:130](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L130)

The doc comment span (for diagnostics and directives).

***

### entry

```ts
entry: CssDocEntry;
```

Defined in: [packages/index/src/index.ts:126](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L126)

***

### memberSpans

```ts
memberSpans: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/index.ts:134](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L134)

Spans keyed by [memberKey](../functions/memberKey.md), e.g. `modifier:-color-secondary`, `property:--value`.

***

### propertyValues

```ts
propertyValues: Map<string, Set<string>>;
```

Defined in: [packages/index/src/index.ts:151](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L151)

Distinct values seen for each property declared inside this record's rules.

***

### resetValueUsages

```ts
resetValueUsages: object[];
```

Defined in: [packages/index/src/index.ts:153](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L153)

Declarations that include reset-like keywords (`unset`/`initial`/`inherit`/`revert`).

#### property

```ts
property: string;
```

#### span?

```ts
span?: SourceSpan;
```

#### value

```ts
value: string;
```

***

### ruleSpan?

```ts
ruleSpan?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:132](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L132)

The rule span (for definitions).

***

### selectorText

```ts
selectorText: string;
```

Defined in: [packages/index/src/index.ts:149](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L149)

The concatenated selector text of the record's rules (used for drift detection).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:128](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/index/src/index.ts#L128)

The record's definition span (its base-class rule, else its doc comment).
