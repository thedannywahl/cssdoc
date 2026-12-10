# Interface: CssdocTag

Defined in: [packages/spec/src/index.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L32)

One tag in the canonical vocabulary.

## Properties

### aliasFor?

```ts
aliasFor?: string;
```

Defined in: [packages/spec/src/index.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L38)

The canonical tag (without `@`) this tag is an alias of, e.g. `name` aliases `component`.

***

### allowMultiple?

```ts
allowMultiple?: boolean;
```

Defined in: [packages/spec/src/index.ts:40](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L40)

Whether the tag may appear more than once in a comment.

***

### argument?

```ts
argument?: CssdocTagArgument;
```

Defined in: [packages/spec/src/index.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L46)

For the argument-bearing tags, the shape of the token that follows the tag.

***

### description?

```ts
description?: string;
```

Defined in: [packages/spec/src/index.ts:48](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L48)

A one-line description of the tag's purpose, surfaced in editor completions/hover.

***

### headerOnly?

```ts
headerOnly?: boolean;
```

Defined in: [packages/spec/src/index.ts:42](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L42)

Whether an inline tag is valid only in a block-tag header.

***

### kind

```ts
kind: CssdocTagKind;
```

Defined in: [packages/spec/src/index.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L36)

The tag's syntactic kind.

***

### name

```ts
name: string;
```

Defined in: [packages/spec/src/index.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L34)

The tag name, without the leading `@` (e.g. `modifier`).

***

### recordKind?

```ts
recordKind?: CssdocRecordKind;
```

Defined in: [packages/spec/src/index.ts:44](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L44)

For `record` tags, the [CssdocRecordKind](../type-aliases/CssdocRecordKind.md) the tag selects.
