# Type Alias: HoverSectionOrder

```ts
type HoverSectionOrder = readonly HoverSectionKey[];
```

Defined in: [packages/providers/src/types.ts:262](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L262)

The order sections render in the hover card, and which ones render. Defaults to
[HOVER\_SECTION\_KEYS](../variables/HOVER_SECTION_KEYS.md); supply a subset/reordering to move or drop sections (unlisted sections are
omitted). The fixed header (name · kind · release stage · since) always leads.
