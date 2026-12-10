# Interface: HoverReferenceContext

Defined in: [packages/providers/src/aspects/record-hover.ts:101](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects/record-hover.ts#L101)

Project-aware reference destinations and visibility for record hovers.

## Extends

- [`ReferenceRenderContext`](ReferenceRenderContext.md)

## Properties

### baseHref

```ts
baseHref: string;
```

Defined in: [packages/index/src/render-reference.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L19)

Prefix for pages emitted from the workspace.

#### Inherited from

[`ReferenceRenderContext`](ReferenceRenderContext.md).[`baseHref`](ReferenceRenderContext.md#basehref)

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [packages/index/src/render-reference.ts:23](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L23)

Explicit output destinations keyed by portable reference.

#### Inherited from

[`ReferenceRenderContext`](ReferenceRenderContext.md).[`destinations`](ReferenceRenderContext.md#destinations)

***

### extension

```ts
extension: string;
```

Defined in: [packages/index/src/render-reference.ts:21](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L21)

Page suffix for the output format, including its leading dot.

#### Inherited from

[`ReferenceRenderContext`](ReferenceRenderContext.md).[`extension`](ReferenceRenderContext.md#extension)

***

### lookupFor?

```ts
lookupFor?: (context) => ReferenceLookup;
```

Defined in: [packages/providers/src/aspects/record-hover.ts:103](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects/record-hover.ts#L103)

Resolve each inherited prose body in its author's original scope.

#### Parameters

##### context

[`PublicProseContext`](PublicProseContext.md)

#### Returns

[`ReferenceLookup`](ReferenceLookup.md)

***

### providers?

```ts
providers?: ReadonlyMap<string, ReferenceLookupScope>;
```

Defined in: [packages/index/src/render-reference.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L25)

Consumer-side provider scopes and their configured page prefixes.

#### Inherited from

[`ReferenceRenderContext`](ReferenceRenderContext.md).[`providers`](ReferenceRenderContext.md#providers)

***

### view?

```ts
view?: "public" | "author";
```

Defined in: [packages/providers/src/aspects/record-hover.ts:105](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects/record-hover.ts#L105)

Show private project content when viewing an author's own records.

***

### viewForEntry?

```ts
viewForEntry?: (entry) => "public" | "author";
```

Defined in: [packages/providers/src/aspects/record-hover.ts:107](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects/record-hover.ts#L107)

Select the view of each record when an index contains project and provider records.

#### Parameters

##### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

#### Returns

`"public"` \| `"author"`
