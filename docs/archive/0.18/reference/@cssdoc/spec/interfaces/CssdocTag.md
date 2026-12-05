# Interface: CssdocTag

Defined in: [packages/spec/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L27)

One tag in the canonical vocabulary.

## Properties

### aliasFor?

```ts
aliasFor?: string;
```

Defined in: [packages/spec/src/index.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L33)

The canonical tag (without `@`) this tag is an alias of, e.g. `csspart` aliases `part`.

***

### allowMultiple?

```ts
allowMultiple?: boolean;
```

Defined in: [packages/spec/src/index.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L35)

Whether the tag may appear more than once in a comment.

***

### argument?

```ts
argument?: CssdocTagArgument;
```

Defined in: [packages/spec/src/index.ts:39](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L39)

For the argument-bearing tags, the shape of the token that follows the tag.

***

### description?

```ts
description?: string;
```

Defined in: [packages/spec/src/index.ts:41](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L41)

A one-line description of the tag's purpose, surfaced in editor completions/hover.

***

### kind

```ts
kind: CssdocTagKind;
```

Defined in: [packages/spec/src/index.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L31)

The tag's syntactic kind.

***

### name

```ts
name: string;
```

Defined in: [packages/spec/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L29)

The tag name, without the leading `@` (e.g. `modifier`).

***

### recordKind?

```ts
recordKind?: CssdocRecordKind;
```

Defined in: [packages/spec/src/index.ts:37](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/spec/src/index.ts#L37)

For `record` tags, the [CssdocRecordKind](../type-aliases/CssdocRecordKind.md) the tag selects.
