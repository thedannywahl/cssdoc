# Interface: RenderIndexOptions

Defined in: [emitters/markdown/src/render.ts:218](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L218)

Options controlling how the index renders.

## Extended by

- [`BuildCssApiOptions`](BuildCssApiOptions.md)
- [`EmitCssApiOptions`](../../typedoc/interfaces/EmitCssApiOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/markdown/src/render.ts:224](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L224)

Link prefix for page links (defaults to `"/"`; e.g. `"/api/css/"`).

***

### groups?

```ts
groups?: readonly string[];
```

Defined in: [emitters/markdown/src/render.ts:230](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L230)

Explicit group order for the sidebar and index. Listed labels come first, in this order; any
unlisted group follows in the default order ([KIND\_GROUPS](../variables/KIND_GROUPS.md) kinds, then custom `@group` groups
in first-appearance order). Omitted → the default order. See [groupEntries](../functions/groupEntries.md).

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:232](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L232)

Include records marked `@visibility internal`; defaults to false.

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/markdown/src/render.ts:222](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L222)

An intro paragraph under the H1.

***

### title?

```ts
title?: string;
```

Defined in: [emitters/markdown/src/render.ts:220](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L220)

The index H1 (defaults to `"CSS API reference"`).
