# Function: renderReference()

```ts
function renderReference(link, context): RenderedReference;
```

Defined in: [packages/index/src/render-reference.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/render-reference.ts#L91)

Resolve a structured link for a particular output without storing output-specific hrefs.

Unresolved or unsafe targets retain only their display label.

## Parameters

### link

[`CssDocProseLink`](../../core/interfaces/CssDocProseLink.md)

### context

[`ReferenceRenderContext`](../interfaces/ReferenceRenderContext.md)

## Returns

[`RenderedReference`](../interfaces/RenderedReference.md)
