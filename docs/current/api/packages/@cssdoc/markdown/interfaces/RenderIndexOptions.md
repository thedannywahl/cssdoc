# Interface: RenderIndexOptions

Defined in: [emitters/markdown/src/render.ts:159](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L159)

Options controlling how the index renders.

## Extended by

- [`BuildCssApiOptions`](BuildCssApiOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/markdown/src/render.ts:169](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L169)

Link prefix for page links (defaults to `"/"`; e.g. `"/api/css/"`).

***

### groups?

```ts
groups?: readonly string[];
```

Defined in: [emitters/markdown/src/render.ts:175](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L175)

Explicit group order for the sidebar and index. Listed labels come first, in this order; any
unlisted group follows in the default order ([KIND\_GROUPS](../variables/KIND_GROUPS.md) kinds, then custom `@group` groups
in first-appearance order). Omitted → the default order. See [groupEntries](../functions/groupEntries.md).

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:177](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L177)

Include records marked `{@private}`; defaults to false.

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:161](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L161)

Include private authoring content without public projection.

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/markdown/src/render.ts:167](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L167)

An intro paragraph under the H1.

***

### lookupFor?

```ts
lookupFor?: (context) => ReferenceLookup;
```

Defined in: [emitters/markdown/src/render.ts:163](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L163)

Resolve private-link visibility in the original prose source.

#### Parameters

##### context

[`PublicProseContext`](../../cssdoc/interfaces/PublicProseContext.md)

#### Returns

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

***

### title?

```ts
title?: string;
```

Defined in: [emitters/markdown/src/render.ts:165](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L165)

The index H1 (defaults to `"CSS API reference"`).
