# Interface: RenderLlmsOptions

Defined in: [emitters/llms/src/index.ts:40](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/llms/src/index.ts#L40)

Options for the digest header.

## Extended by

- [`WriteLlmsOptions`](WriteLlmsOptions.md)

## Properties

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/llms/src/index.ts:46](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/llms/src/index.ts#L46)

Include records marked `@visibility internal`; defaults to false.

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/llms/src/index.ts:44](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/llms/src/index.ts#L44)

A one-line summary rendered as a blockquote under the title.

***

### title?

```ts
title?: string;
```

Defined in: [emitters/llms/src/index.ts:42](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/llms/src/index.ts#L42)

The H1 title (default `"CSS components"`).
