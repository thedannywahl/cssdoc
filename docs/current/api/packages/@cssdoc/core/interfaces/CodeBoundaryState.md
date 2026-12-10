# Interface: CodeBoundaryState

Defined in: [packages/core/src/code-boundaries.ts:13](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/code-boundaries.ts#L13)

State for recognizing code blocks in framing-free documentation text.

## Properties

### containers

```ts
containers: Container[];
```

Defined in: [packages/core/src/code-boundaries.ts:15](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/code-boundaries.ts#L15)

Active Markdown containers, from outermost to innermost.

***

### fence?

```ts
fence?: object;
```

Defined in: [packages/core/src/code-boundaries.ts:17](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/code-boundaries.ts#L17)

An open fenced code block.

#### containers

```ts
containers: Container[];
```

#### info

```ts
info: string;
```

#### length

```ts
length: number;
```

#### marker

```ts
marker: string;
```

***

### indented

```ts
indented: boolean;
```

Defined in: [packages/core/src/code-boundaries.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/code-boundaries.ts#L19)

Whether an indented code block is active.

***

### paragraph

```ts
paragraph: boolean;
```

Defined in: [packages/core/src/code-boundaries.ts:21](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/code-boundaries.ts#L21)

Whether a paragraph is active in the current container.
