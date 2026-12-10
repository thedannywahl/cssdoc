# Interface: ReferenceLookup

Defined in: [packages/index/src/reference-types.ts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L89)

Workspace and provider scopes used for reference resolution.

## Extended by

- [`ProjectInputs`](../../config/interfaces/ProjectInputs.md)
- [`ResolvedProject`](ResolvedProject.md)

## Properties

### providers?

```ts
providers?: ReadonlyMap<string, ReferenceLookupScope>;
```

Defined in: [packages/index/src/reference-types.ts:93](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L93)

Provider candidate sets keyed by consumer-side ID; omit when the registry is unknown.

***

### workspace

```ts
workspace: ReferenceLookupScope;
```

Defined in: [packages/index/src/reference-types.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L91)

Candidate set used by unqualified and local source-qualified references.
