# Interface: RecordInfo

Defined in: [packages/index/src/index.ts:156](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L156)

One record in the index: its model entry plus source spans and the facts drift checks need.

## Properties

### authoredModifierLines

```ts
authoredModifierLines: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/index.ts:177](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L177)

The single-line span of each `@modifier` tag's own line in the doc comment, keyed by name.

***

### authoredModifiers

```ts
authoredModifiers: Set<string>;
```

Defined in: [packages/index/src/index.ts:168](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L168)

Modifier names authored via `@modifier` (used for drift detection).

***

### authoredPartLines

```ts
authoredPartLines: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/index.ts:179](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L179)

The single-line span of each `@part` tag's own line in the doc comment, keyed by name.

***

### authoredParts

```ts
authoredParts: Map<string, string>;
```

Defined in: [packages/index/src/index.ts:173](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L173)

Parts authored via `@part`, keyed by derived name → original CSS selector.
Class parts store `.${name}`; attribute/ID/:host parts store their full selector.

***

### authoredShadowParts

```ts
authoredShadowParts: Set<string>;
```

Defined in: [packages/index/src/index.ts:175](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L175)

Shadow-part names authored via `@csspart` (used for drift detection).

***

### docCommentSpan?

```ts
docCommentSpan?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:162](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L162)

The doc comment span (for diagnostics and directives).

***

### entry

```ts
entry: CssDocEntry;
```

Defined in: [packages/index/src/index.ts:158](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L158)

Parsed model record.

***

### memberSpans

```ts
memberSpans: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/index.ts:166](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L166)

Spans keyed by [memberKey](../functions/memberKey.md), e.g. `modifier:-color-secondary`, `property:--value`.

***

### propertyValues

```ts
propertyValues: Map<string, Set<string>>;
```

Defined in: [packages/index/src/index.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L183)

Distinct values seen for each property declared inside this record's rules.

***

### resetValueUsages

```ts
resetValueUsages: object[];
```

Defined in: [packages/index/src/index.ts:185](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L185)

Declarations that include reset-like keywords (`unset`/`initial`/`inherit`/`revert`).

#### property

```ts
property: string;
```

Name of the declaration's property.

#### span?

```ts
span?: SourceSpan;
```

Declaration range, when known.

#### value

```ts
value: string;
```

Authored declaration value.

***

### ruleSpan?

```ts
ruleSpan?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:164](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L164)

The rule span (for definitions).

***

### selectorText

```ts
selectorText: string;
```

Defined in: [packages/index/src/index.ts:181](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L181)

The concatenated selector text of the record's rules (used for drift detection).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/index.ts:160](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/index/src/index.ts#L160)

The record's definition span (its base-class rule, else its doc comment).
