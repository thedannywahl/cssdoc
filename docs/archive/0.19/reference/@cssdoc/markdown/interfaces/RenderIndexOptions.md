# Interface: RenderIndexOptions

Defined in: [emitters/markdown/src/render.ts:179](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L179)

Options controlling how the index renders.

## Extended by

- [`BuildCssApiOptions`](BuildCssApiOptions.md)
- [`EmitCssApiOptions`](../../typedoc/interfaces/EmitCssApiOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/markdown/src/render.ts:185](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L185)

Link prefix for page links (defaults to `"/"`; e.g. `"/api/css/"`).

***

### groups?

```ts
groups?: readonly string[];
```

Defined in: [emitters/markdown/src/render.ts:191](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L191)

Explicit group order for the sidebar and index. Listed labels come first, in this order; any
unlisted group follows in the default order ([KIND\_GROUPS](../variables/KIND_GROUPS.md) kinds, then custom `@group` groups
in first-appearance order). Omitted → the default order. See [groupEntries](../functions/groupEntries.md).

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:193](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L193)

Include records marked `@visibility internal`; defaults to false.

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/markdown/src/render.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L183)

An intro paragraph under the H1.

***

### title?

```ts
title?: string;
```

Defined in: [emitters/markdown/src/render.ts:181](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L181)

The index H1 (defaults to `"CSS API reference"`).
