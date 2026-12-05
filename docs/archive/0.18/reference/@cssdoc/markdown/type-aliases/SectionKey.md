# Type Alias: SectionKey

```ts
type SectionKey = 
  | "demo"
  | "examples"
  | "usage"
  | "annotations"
  | "modifiers"
  | "parts"
  | "shadowParts"
  | "pseudoElements"
  | "states"
  | "slots"
  | "structure"
  | "subcomponents"
  | "cssProperties"
  | "functions"
  | "animations"
  | "layers"
  | "conditions"
  | "tokensConsumed"
  | "compat"
  | "accessibility"
  | "related"
  | "see";
```

Defined in: [emitters/markdown/src/render.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/markdown/src/render.ts#L33)

The reorderable `##` sections of a record page, in default render order. The page header (title,
base-class line, deprecation warning, remarks, and the Since/Group/Source meta line) is fixed above
these. Pass [RenderEntryOptions.sectionOrder](../interfaces/RenderEntryOptions.md#sectionorder) to reorder or drop sections.
