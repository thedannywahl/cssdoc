# Interface: MermaidOptions

Defined in: [packages/core/src/mermaid.ts:38](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/mermaid.ts#L38)

Options for [toMermaid](../functions/toMermaid.md).

## Properties

### direction?

```ts
direction?: "TD" | "LR";
```

Defined in: [packages/core/src/mermaid.ts:40](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/mermaid.ts#L40)

Flowchart orientation (default `"TD"`, top-down).

***

### resolveComponent?

```ts
resolveComponent?: ResolveStructureComponent;
```

Defined in: [packages/core/src/mermaid.ts:51](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/mermaid.ts#L51)

Classify a bare class as a *sibling component* — a child that is itself a documented record. Such
nodes get the stadium shape, are labelled by component name, and (when an `href` is returned) link
to that component's page. Absent → every non-slot, non-root node is a plain part.

***

### self?

```ts
self?: string;
```

Defined in: [packages/core/src/mermaid.ts:45](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/mermaid.ts#L45)

The current record's base class, no leading dot (e.g. `alert`). Its top-level node renders as the
diagram root; a descendant that references the same class stays a part, never a sibling component.
