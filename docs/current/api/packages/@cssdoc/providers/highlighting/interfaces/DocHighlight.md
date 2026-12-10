# Interface: DocHighlight

Defined in: [packages/providers/src/highlighting.ts:56](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L56)

A source-mapped doc-comment highlighting span.

## Properties

### end

```ts
end: number;
```

Defined in: [packages/providers/src/highlighting.ts:60](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L60)

Exclusive UTF-16 offset in the supplied comment.

***

### markdownKind?

```ts
markdownKind?: 
  | "list"
  | "link"
  | "blockquote"
  | "emphasis"
  | "heading"
  | "image"
  | "strong"
  | "thematicBreak";
```

Defined in: [packages/providers/src/highlighting.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L78)

Markdown construct for a Markdown span.

***

### role

```ts
role: 
  | "property"
  | "markdown"
  | "code"
  | "argument"
  | "blockTag"
  | "divider"
  | "inlineTag"
  | "inlinePunctuation"
  | "inlineContent"
  | "structureSelector"
  | "structureAtRule"
  | "structurePunctuation";
```

Defined in: [packages/providers/src/highlighting.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L62)

Semantic role of this span.

***

### start

```ts
start: number;
```

Defined in: [packages/providers/src/highlighting.ts:58](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L58)

Inclusive UTF-16 offset in the supplied comment.

***

### tag

```ts
tag: string;
```

Defined in: [packages/providers/src/highlighting.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L76)

Canonical name of the containing tag, without `@`.
