# Function: projectPublicEntry()

```ts
function projectPublicEntry(entry): CssDocEntry;
```

Defined in: [packages/core/src/examples.ts:84](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L84)

Remove currently modeled private content from an entry for public serialization.

## Parameters

### entry

[`CssDocEntry`](../interfaces/CssDocEntry.md)

A parsed record, including internal authoring content.

## Returns

[`CssDocEntry`](../interfaces/CssDocEntry.md)

A non-mutating projection without private examples, prose, remarks, or to-dos.
