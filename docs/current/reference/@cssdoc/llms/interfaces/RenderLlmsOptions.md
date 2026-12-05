# Interface: RenderLlmsOptions

Defined in: [emitters/llms/src/index.ts:45](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L45)

Options for the digest header.

## Extended by

- [`WriteLlmsOptions`](WriteLlmsOptions.md)

## Properties

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/llms/src/index.ts:51](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L51)

Include records marked `@visibility internal`; defaults to false.

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/llms/src/index.ts:49](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L49)

A one-line summary rendered as a blockquote under the title.

***

### title?

```ts
title?: string;
```

Defined in: [emitters/llms/src/index.ts:47](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L47)

The H1 title (default `"CSS components"`).
