# Interface: ProjectInputs

Defined in: [packages/config/src/project/inputs.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/inputs.ts#L26)

Source indexes and errors collected before project-wide reference resolution.

## Extends

- [`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

## Extended by

- [`CssDocProject`](CssDocProject.md)

## Properties

### messages

```ts
messages: readonly string[];
```

Defined in: [packages/config/src/project/inputs.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/inputs.ts#L29)

Discovery/provider errors; nonempty messages mean the project is unsuitable for complete publication.

***

### providers

```ts
providers: ReadonlyMap<string, ReferenceLookupScope>;
```

Defined in: [packages/config/src/project/inputs.ts:27](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/inputs.ts#L27)

Provider candidate sets keyed by consumer-side ID; omit when the registry is unknown.

#### Overrides

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md).[`providers`](../../cssdoc/interfaces/ReferenceLookup.md#providers)

***

### workspace

```ts
workspace: ReferenceLookupScope;
```

Defined in: [packages/index/src/reference-types.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L91)

Candidate set used by unqualified and local source-qualified references.

#### Inherited from

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md).[`workspace`](../../cssdoc/interfaces/ReferenceLookup.md#workspace)
