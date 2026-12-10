# Interface: AuthoredDocTag

Defined in: [packages/index/src/model-types.ts:20](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L20)

A source-preserving block tag and its effective support state at parse time.

## Properties

### allowMultiple?

```ts
allowMultiple?: boolean;
```

Defined in: [packages/index/src/model-types.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L51)

Whether the configured definition allows repeated occurrences.

***

### argument

```ts
argument: string;
```

Defined in: [packages/index/src/model-types.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L32)

Header argument before the prose divider, or the complete first-line argument if absent.

***

### canonicalName?

```ts
canonicalName?: string;
```

Defined in: [packages/index/src/model-types.ts:24](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L24)

Canonical name after resolving a configured alias.

***

### enabled

```ts
enabled: boolean;
```

Defined in: [packages/index/src/model-types.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L49)

Whether the registered tag is enabled.

***

### exampleLabels?

```ts
exampleLabels?: readonly string[];
```

Defined in: [packages/index/src/model-types.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L62)

Parsed labels for an `@example` block, when present.

***

### hasDivider

```ts
hasDivider: boolean;
```

Defined in: [packages/index/src/model-types.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L45)

Whether the first line contains a top-level prose divider.

***

### headerMetadata

```ts
headerMetadata: readonly InlineTag[];
```

Defined in: [packages/index/src/model-types.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L30)

Recognized scoped metadata in the header, with canonical names and relative ranges.

***

### headerText

```ts
headerText: string;
```

Defined in: [packages/index/src/model-types.ts:28](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L28)

First-line header text through the subject and metadata, excluding a prose divider.

***

### inlineTagCandidates

```ts
inlineTagCandidates: readonly object[];
```

Defined in: [packages/index/src/model-types.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L53)

Inline-tag-shaped tokens and whether their names were registered at parse time.

***

### known

```ts
known: boolean;
```

Defined in: [packages/index/src/model-types.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L47)

Whether the tag is registered in the active configuration.

***

### name

```ts
name: string;
```

Defined in: [packages/index/src/model-types.ts:22](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L22)

Authored tag name without `@`.

***

### prose?

```ts
prose?: object;
```

Defined in: [packages/index/src/model-types.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L36)

Effective source-mapped prose body, when the block has one.

#### mode

```ts
mode: "plain" | "markdown";
```

Effective interpretation selected by the active configuration.

#### span?

```ts
span?: SourceSpan;
```

Source range of the effective prose body, when source positions are available.

#### text

```ts
text: string;
```

Authored prose, excluding example code.

***

### proseText

```ts
proseText: string;
```

Defined in: [packages/index/src/model-types.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L34)

Prose after the divider, or continuation lines when no divider is present.

***

### remarkKind?

```ts
remarkKind?: string;
```

Defined in: [packages/index/src/model-types.ts:60](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L60)

Parsed kind for an `@remarks` block, when present.

***

### remarkKindEnabled?

```ts
remarkKindEnabled?: boolean;
```

Defined in: [packages/index/src/model-types.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L66)

Whether the parsed remark kind is enabled.

***

### remarkKindKnown?

```ts
remarkKindKnown?: boolean;
```

Defined in: [packages/index/src/model-types.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L64)

Whether the remark kind is built in or explicitly configured.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L68)

Exact source span of the block, when source positions are available.

***

### text

```ts
text: string;
```

Defined in: [packages/index/src/model-types.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L26)

Full framing-free block content.
