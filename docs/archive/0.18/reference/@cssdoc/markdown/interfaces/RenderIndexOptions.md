# Interface: RenderIndexOptions

Defined in: [emitters/markdown/src/render.ts:164](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L164)

Options controlling how the index renders.

## Extended by

- [`BuildCssApiOptions`](BuildCssApiOptions.md)
- [`EmitCssApiOptions`](../../typedoc/interfaces/EmitCssApiOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/markdown/src/render.ts:170](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L170)

Link prefix for page links (defaults to `"/"`; e.g. `"/api/css/"`).

***

### groups?

```ts
groups?: readonly string[];
```

Defined in: [emitters/markdown/src/render.ts:176](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L176)

Explicit group order for the sidebar and index. Listed labels come first, in this order; any
unlisted group follows in the default order ([KIND\_GROUPS](../variables/KIND_GROUPS.md) kinds, then custom `@group` groups
in first-appearance order). Omitted → the default order. See [groupEntries](../functions/groupEntries.md).

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:178](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L178)

Include records marked `@visibility internal`; defaults to false.

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/markdown/src/render.ts:168](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L168)

An intro paragraph under the H1.

***

### title?

```ts
title?: string;
```

Defined in: [emitters/markdown/src/render.ts:166](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L166)

The index H1 (defaults to `"CSS API reference"`).
