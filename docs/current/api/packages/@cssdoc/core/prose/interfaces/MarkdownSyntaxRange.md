# Interface: MarkdownSyntaxRange

Defined in: [packages/core/src/full-grammar.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L66)

A source range for one Markdown construct. Nested constructs can overlap.

## Properties

### depth

```ts
depth: number;
```

Defined in: [packages/core/src/full-grammar.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L82)

Nesting depth for resolving overlapping constructs.

***

### end

```ts
end: number;
```

Defined in: [packages/core/src/full-grammar.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L70)

Exclusive UTF-16 source offset.

***

### kind

```ts
kind: 
  | "list"
  | "link"
  | "blockquote"
  | "emphasis"
  | "heading"
  | "image"
  | "strong"
  | "thematicBreak";
```

Defined in: [packages/core/src/full-grammar.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L72)

Markdown AST node type.

***

### start

```ts
start: number;
```

Defined in: [packages/core/src/full-grammar.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L68)

Inclusive UTF-16 source offset.
