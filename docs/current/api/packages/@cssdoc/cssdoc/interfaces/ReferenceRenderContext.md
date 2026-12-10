# Interface: ReferenceRenderContext

Defined in: [packages/index/src/render-reference.ts:17](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L17)

Output-specific destinations for a structured prose link.

## Extended by

- [`HoverReferenceContext`](HoverReferenceContext.md)

## Properties

### baseHref

```ts
baseHref: string;
```

Defined in: [packages/index/src/render-reference.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L19)

Prefix for pages emitted from the workspace.

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [packages/index/src/render-reference.ts:23](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L23)

Explicit output destinations keyed by portable reference.

***

### extension

```ts
extension: string;
```

Defined in: [packages/index/src/render-reference.ts:21](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L21)

Page suffix for the output format, including its leading dot.

***

### providers?

```ts
providers?: ReadonlyMap<string, ReferenceLookupScope>;
```

Defined in: [packages/index/src/render-reference.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L25)

Consumer-side provider scopes and their configured page prefixes.
