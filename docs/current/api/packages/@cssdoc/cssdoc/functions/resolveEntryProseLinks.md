# Function: resolveEntryProseLinks()

```ts
function resolveEntryProseLinks(
   entry, 
   lookupFor, 
   configuration?
): object;
```

Defined in: [packages/index/src/prose-projection.ts:185](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L185)

Attach structured links to an entry's authored prose without changing its text.

This is an authoring model. Public output must project both text and structured targets.

## Parameters

### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

Original or merged record.

### lookupFor

(`context`) => [`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Selects the lookup belonging to each prose body's author.

### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

Active inline-tag vocabulary.

## Returns

`object`

A copied entry and any invalid link syntax.

### entry

```ts
entry: CssDocEntry;
```

### invalid

```ts
invalid: EntryLinkDiagnostic[];
```
