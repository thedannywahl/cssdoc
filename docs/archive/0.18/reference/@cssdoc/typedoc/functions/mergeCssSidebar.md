# Function: mergeCssSidebar()

```ts
function mergeCssSidebar(
   existing, 
   label, 
   cssItems
): SidebarItem[];
```

Defined in: [plugins/typedoc/src/emit.ts:68](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/plugins/typedoc/src/emit.ts#L68)

Merge a CSS section into an existing TypeDoc sidebar, replacing any prior section with the same label.

## Parameters

### existing

[`SidebarItem`](../../markdown/interfaces/SidebarItem.md)[]

The parsed `typedoc-sidebar.json` array.

### label

`string`

The CSS section's label.

### cssItems

[`SidebarItem`](../../markdown/interfaces/SidebarItem.md)[]

The CSS sidebar items (from [buildSidebar](../../markdown/functions/buildSidebar.md)).

## Returns

[`SidebarItem`](../../markdown/interfaces/SidebarItem.md)[]

A new sidebar array with the CSS section appended.
