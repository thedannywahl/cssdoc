# Interface: RenderedReference

Defined in: [packages/index/src/render-reference.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L29)

A display label and, when available, a safe output destination.

## Properties

### href?

```ts
href?: string;
```

Defined in: [packages/index/src/render-reference.ts:33](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L33)

Safe resolved destination; absent when the reference must remain unlinked.

***

### label

```ts
label: string;
```

Defined in: [packages/index/src/render-reference.ts:31](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L31)

Plain display text. Renderers must escape it for their output format.
