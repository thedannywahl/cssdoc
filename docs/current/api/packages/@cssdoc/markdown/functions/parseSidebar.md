# Function: parseSidebar()

```ts
function parseSidebar(value): SidebarItem[];
```

Defined in: [emitters/markdown/src/build.ts:99](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L99)

Validate a parsed sidebar, retaining extra theme-specific properties.

## Parameters

### value

`unknown`

The decoded sidebar JSON.

## Returns

[`SidebarItem`](../interfaces/SidebarItem.md)[]

The validated sidebar nodes.

## Throws

If a node or its nested children have an invalid shape.
