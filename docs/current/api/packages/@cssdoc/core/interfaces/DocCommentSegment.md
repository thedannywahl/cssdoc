# Interface: DocCommentSegment

Defined in: [packages/core/src/blocks.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L62)

A contiguous UTF-16 range shared by block text and the original comment.

## Properties

### length

```ts
length: number;
```

Defined in: [packages/core/src/blocks.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L68)

Length in UTF-16 code units.

***

### sourceStart

```ts
sourceStart: number;
```

Defined in: [packages/core/src/blocks.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L66)

Inclusive offset into the original comment.

***

### textStart

```ts
textStart: number;
```

Defined in: [packages/core/src/blocks.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L64)

Inclusive offset into the block text.
