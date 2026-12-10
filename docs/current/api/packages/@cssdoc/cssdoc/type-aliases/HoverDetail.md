# Type Alias: HoverDetail

```ts
type HoverDetail = "compact" | "full" | "custom";
```

Defined in: [packages/providers/src/types.ts:279](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L279)

How much a component hover card shows. `compact` is the header, summary, deprecation, and a facet
count line; `full` expands every facet that has content into a labelled section; `custom` takes a
per-section [HoverSections](HoverSections.md) map. A shippable stand-in for VS Code's not-yet-stable
hover-verbosity control.
