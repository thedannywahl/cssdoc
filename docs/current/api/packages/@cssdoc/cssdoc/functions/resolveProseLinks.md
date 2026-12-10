# Function: resolveProseLinks()

```ts
function resolveProseLinks(
   text, 
   mode, 
   lookup, 
   configuration?
): object;
```

Defined in: [packages/index/src/prose-projection.ts:150](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L150)

Resolve links once in their original lookup context, preserving offsets and invalid syntax.

This is an authoring result, not a public projection: callers must still remove private targets.

## Parameters

### text

`string`

Authored prose.

### mode

`"plain"` \| `"markdown"`

Effective prose mode.

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Original source and provider scopes.

### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md) = `...`

Active inline-tag vocabulary.

## Returns

`object`

Resolved links and invalid link syntax.

### invalid

```ts
invalid: InvalidProseLink[];
```

### links

```ts
links: CssDocProseLink[];
```
