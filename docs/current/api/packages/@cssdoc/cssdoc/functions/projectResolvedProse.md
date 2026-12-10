# Function: projectResolvedProse()

```ts
function projectResolvedProse(
   text, 
   mode, 
   lookup, 
   options?
): object;
```

Defined in: [packages/index/src/prose-projection.ts:299](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L299)

Project links and rebase their offsets after private or unavailable targets become labels.

A provider's unqualified references are rebased to its consumer-side provider ID. References
to another provider can't be safely rebased and are retained only as literal labels.

## Parameters

### text

`string`

Authored prose.

### mode

`"plain"` \| `"markdown"`

Effective prose mode.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Lookup in the author's source context.

### options?

Optional provider identity, vocabulary, and literal-text encoding.

#### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

#### literalText?

(`text`) => `string`

#### providerId?

`string`

## Returns

`object`

Public prose and its remaining structured links.

### links

```ts
links: CssDocProseLink[];
```

### text

```ts
text: string;
```
