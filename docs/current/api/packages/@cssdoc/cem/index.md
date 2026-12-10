# @cssdoc/cem

`@cssdoc/cem` — generate a Custom Elements Manifest from the cssdoc model. cssdoc's vocabulary is
CEM-aligned (`@property`, `@csspart`, `@cssstate`), so each documented record maps to a declaration
carrying `cssProperties`, `cssParts`, and `cssStates` — making the model interoperable with the CEM
tooling ecosystem.

## Interfaces

- [CemOptions](interfaces/CemOptions.md)
- [CustomElementsManifest](interfaces/CustomElementsManifest.md)

## Functions

- [toCem](functions/toCem.md)
- [writeCem](functions/writeCem.md)
