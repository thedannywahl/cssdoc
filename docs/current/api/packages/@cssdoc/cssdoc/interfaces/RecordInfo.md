# Interface: RecordInfo

Defined in: [packages/index/src/model-types.ts:174](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L174)

One record in the index: its model entry plus source spans and the facts drift checks need.

## Properties

### authoredDocTags?

```ts
authoredDocTags?: readonly AuthoredDocTag[];
```

Defined in: [packages/index/src/model-types.ts:184](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L184)

Source-preserving doc-comment blocks, including unknown and disabled tags.

***

### authoredModifierLines

```ts
authoredModifierLines: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/model-types.ts:217](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L217)

The single-line span of each `@modifier` tag's own line in the doc comment, keyed by name.

***

### authoredModifiers

```ts
authoredModifiers: Set<string>;
```

Defined in: [packages/index/src/model-types.ts:208](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L208)

Modifier names authored via `@modifier` (used for drift detection).

***

### authoredPartLines

```ts
authoredPartLines: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/model-types.ts:219](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L219)

The single-line span of each `@part` tag's own line in the doc comment, keyed by name.

***

### authoredParts

```ts
authoredParts: Map<string, string>;
```

Defined in: [packages/index/src/model-types.ts:213](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L213)

Parts authored via `@part`, keyed by derived name → original CSS selector.
Class parts store `.${name}`; attribute/ID/:host parts store their full selector.

***

### authoredShadowParts

```ts
authoredShadowParts: Set<string>;
```

Defined in: [packages/index/src/model-types.ts:215](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L215)

Shadow-part names authored via `@csspart` (used for drift detection).

***

### containerOccurrences?

```ts
containerOccurrences?: readonly ContainerOccurrence[];
```

Defined in: [packages/index/src/model-types.ts:204](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L204)

CSS container occurrences; absent when the source can't be analyzed as plain CSS.

***

### cssPartNames?

```ts
cssPartNames?: readonly string[];
```

Defined in: [packages/index/src/model-types.ts:225](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L225)

Class-based part identities collected from CSS before authored aliases are applied.

***

### cssPropertyRegistrations?

```ts
cssPropertyRegistrations?: Map<string, {
  inherits?: string;
  initialValue?: string;
  syntax?: string;
  syntaxSpan?: SourceSpan;
}>;
```

Defined in: [packages/index/src/model-types.ts:190](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L190)

Raw descriptors from CSS `@property` registrations, before authored documentation is merged.

***

### docCommentSpan?

```ts
docCommentSpan?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:180](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L180)

The doc comment span (for diagnostics and directives).

***

### docPreludeSpan?

```ts
docPreludeSpan?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:182](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L182)

First nonempty authored text before the comment's first tag, when present.

***

### entry

```ts
entry: CssDocEntry;
```

Defined in: [packages/index/src/model-types.ts:176](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L176)

Parsed model record.

***

### mediaOccurrences?

```ts
mediaOccurrences?: readonly MediaOccurrence[];
```

Defined in: [packages/index/src/model-types.ts:202](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L202)

CSS media occurrences; absent when the source can't be analyzed as plain CSS.

***

### memberSpans

```ts
memberSpans: Map<string, SourceSpan>;
```

Defined in: [packages/index/src/model-types.ts:188](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L188)

Spans keyed by [memberKey](../functions/memberKey.md), e.g. `modifier:-color-secondary`, `property:--value`.

***

### propertyValues

```ts
propertyValues: Map<string, Set<string>>;
```

Defined in: [packages/index/src/model-types.ts:227](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L227)

Distinct values seen for each property declared inside this record's rules.

***

### resetValueUsages

```ts
resetValueUsages: object[];
```

Defined in: [packages/index/src/model-types.ts:229](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L229)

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

Defined in: [packages/index/src/model-types.ts:186](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L186)

The rule span (for definitions).

***

### scopeOccurrences?

```ts
scopeOccurrences?: readonly ScopeOccurrence[];
```

Defined in: [packages/index/src/model-types.ts:200](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L200)

CSS scope occurrences; absent when the index was built without source CSS.

***

### selectorSources?

```ts
selectorSources?: readonly string[];
```

Defined in: [packages/index/src/model-types.ts:223](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L223)

Individual source selectors, when source CSS is available.

***

### selectorText

```ts
selectorText: string;
```

Defined in: [packages/index/src/model-types.ts:221](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L221)

The concatenated selector text of the record's rules (used for drift detection).

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:178](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L178)

The record's definition span (its base-class rule, else its doc comment).

***

### stylesheetPropertyRegistrations?

```ts
stylesheetPropertyRegistrations?: Map<string, {
  inherits?: string;
  initialValue?: string;
  syntax?: string;
}>;
```

Defined in: [packages/index/src/model-types.ts:195](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L195)

Descriptors registered anywhere in the stylesheet, for documented properties.

***

### supportsOccurrences?

```ts
supportsOccurrences?: readonly SupportsOccurrence[];
```

Defined in: [packages/index/src/model-types.ts:206](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L206)

CSS supports occurrences; absent when the source can't be analyzed as plain CSS.
