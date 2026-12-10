# Interface: CssDocProject

Defined in: [packages/config/src/project/load.ts:20](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L20)

Project records, resolution outcomes, and the original source contexts for their prose.

## Extends

- [`ProjectInputs`](ProjectInputs.md)

## Properties

### configuration

```ts
configuration: CssDocConfiguration;
```

Defined in: [packages/config/src/project/load.ts:22](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L22)

Configuration used to parse and resolve the project's source files.

***

### linkErrors

```ts
linkErrors: readonly (EntryLinkDiagnostic & object)[];
```

Defined in: [packages/config/src/project/load.ts:24](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L24)

Link syntax errors in workspace records.

***

### lookupFor

```ts
lookupFor: (context) => ReferenceLookup;
```

Defined in: [packages/config/src/project/load.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L26)

Lookup appropriate to a prose body's original author.

#### Parameters

##### context

[`PublicProseContext`](../../cssdoc/interfaces/PublicProseContext.md)

#### Returns

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

***

### messages

```ts
messages: readonly string[];
```

Defined in: [packages/config/src/project/inputs.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/inputs.ts#L29)

Discovery/provider errors; nonempty messages mean the project is unsuitable for complete publication.

#### Inherited from

[`ProjectInputs`](ProjectInputs.md).[`messages`](ProjectInputs.md#messages)

***

### providers

```ts
providers: ReadonlyMap<string, ReferenceLookupScope>;
```

Defined in: [packages/config/src/project/inputs.ts:27](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/inputs.ts#L27)

Provider candidate sets keyed by consumer-side ID; omit when the registry is unknown.

#### Inherited from

[`ProjectInputs`](ProjectInputs.md).[`providers`](ProjectInputs.md#providers)

***

### workspace

```ts
workspace: ReferenceLookupScope;
```

Defined in: [packages/index/src/reference-types.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L91)

Candidate set used by unqualified and local source-qualified references.

#### Inherited from

[`ProjectInputs`](ProjectInputs.md).[`workspace`](ProjectInputs.md#workspace)
