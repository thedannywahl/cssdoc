# Function: buildSidebar()

```ts
function buildSidebar(
   entries, 
   baseHref?, 
   groups?, 
   destinations?
): SidebarItem[];
```

Defined in: [emitters/markdown/src/build.ts:162](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L162)

Build the sidebar tree (Overview, then a group per `@group` or kind). Grouping and order follow
[groupEntries](groupEntries.md); pass `groups` for an explicit label order.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

### baseHref?

`string` = `"/"`

### groups?

readonly `string`[]

### destinations?

`Readonly`\<`Record`\<`string`, `string`\>\>

## Returns

[`SidebarItem`](../interfaces/SidebarItem.md)[]
