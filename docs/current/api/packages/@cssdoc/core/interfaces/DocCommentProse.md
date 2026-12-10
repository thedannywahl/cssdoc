# Interface: DocCommentProse

Defined in: [packages/core/src/prose/shared.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L41)

Source-preserving prose extracted from a doc-comment block.

## Properties

### enabled?

```ts
enabled?: boolean;
```

Defined in: [packages/core/src/prose/shared.ts:55](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L55)

Whether the configured remark-kind policy enables this occurrence.

***

### exampleIndex?

```ts
exampleIndex?: number;
```

Defined in: [packages/core/src/prose/shared.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L70)

Index into the record's examples, for example prose.

***

### field?

```ts
field?: "remarks" | "summary";
```

Defined in: [packages/core/src/prose/shared.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L68)

Model field populated by this occurrence, when it is the effective value.

***

### header

```ts
header: string;
```

Defined in: [packages/core/src/prose/shared.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L45)

Authored header before the prose divider.

***

### inheritedFrom?

```ts
inheritedFrom?: object;
```

Defined in: [packages/core/src/prose/shared.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L59)

Original record and file when this prose was inherited through `@extends`.

#### file?

```ts
file?: string;
```

Optional source file where it was authored.

#### name

```ts
name: string;
```

Canonical name of the record that authored this prose.

#### providerId?

```ts
providerId?: string;
```

Provider containing the source record, when it isn't in the workspace.

***

### links?

```ts
links?: CssDocProseLink[];
```

Defined in: [packages/core/src/prose/shared.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L51)

Inline links resolved against the prose's original scope.

***

### mode

```ts
mode: "plain" | "markdown";
```

Defined in: [packages/core/src/prose/shared.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L49)

Effective interpretation; lite always uses plain.

***

### private?

```ts
private?: boolean;
```

Defined in: [packages/core/src/prose/shared.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L57)

Whether the prose is private.

***

### remarkKind?

```ts
remarkKind?: string;
```

Defined in: [packages/core/src/prose/shared.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L53)

Remark kind, if present.

***

### span

```ts
span: object;
```

Defined in: [packages/core/src/prose/shared.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L72)

UTF-16 range relative to the original comment.

#### end

```ts
end: number;
```

Exclusive UTF-16 offset of the prose in the original comment.

#### start

```ts
start: number;
```

Inclusive UTF-16 offset of the prose in the original comment.

***

### tag

```ts
tag: string;
```

Defined in: [packages/core/src/prose/shared.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L43)

Canonical block-tag name without `@`.

***

### text

```ts
text: string;
```

Defined in: [packages/core/src/prose/shared.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L47)

Framing-free authored prose.
