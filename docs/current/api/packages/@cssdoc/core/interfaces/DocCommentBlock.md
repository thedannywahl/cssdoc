# Interface: DocCommentBlock

Defined in: [packages/core/src/blocks.ts:48](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L48)

A tag block and its source range within a doc-comment input.

## Properties

### end

```ts
end: number;
```

Defined in: [packages/core/src/blocks.ts:54](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L54)

Exclusive UTF-16 offset of the last non-whitespace character in the block.

***

### header?

```ts
header?: DocCommentHeaderAnalysis;
```

Defined in: [packages/core/src/blocks.ts:58](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L58)

One parsed tag header for the block's first line, when a divider is present.

***

### segments

```ts
segments: DocCommentSegment[];
```

Defined in: [packages/core/src/blocks.ts:56](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L56)

Framing-free text segments and their corresponding source offsets.

***

### start

```ts
start: number;
```

Defined in: [packages/core/src/blocks.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L52)

Inclusive UTF-16 offset of the tag opener.

***

### text

```ts
text: string;
```

Defined in: [packages/core/src/blocks.ts:50](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L50)

Framing-free block text.
