# Interface: StructureVariant

Defined in: [packages/core/src/model.ts:298](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L298)

One alternative DOM shape for a component, from a top-level `@variant <name>? { … }` block inside
`@structure` — only present when the author needs to say "pick one of these" (e.g. a `<label>`
wrapping a control vs. a `<label for>` + a sibling control), as opposed to [StructureNode](StructureNode.md)'s
default of "these roots all coexist".

## Properties

### name?

```ts
name?: string;
```

Defined in: [packages/core/src/model.ts:300](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L300)

The author-supplied name from `@variant <name>`, when given (bare `@variant` omits it).

***

### nodes

```ts
nodes: StructureNode[];
```

Defined in: [packages/core/src/model.ts:302](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L302)

This variant's root nodes, parsed the same way a plain `@structure` body is.
