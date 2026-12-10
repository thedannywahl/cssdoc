# Interface: ResolvedProject

Defined in: [packages/index/src/public-model.ts:33](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L33)

A resolved authoring project suitable for public output.

## Extends

- [`ReferenceLookup`](ReferenceLookup.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/index/src/public-model.ts:37](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L37)

Configuration used to parse the project's source files.

***

### lookupFor

```ts
lookupFor: (context) => ReferenceLookup;
```

Defined in: [packages/index/src/public-model.ts:39](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L39)

Select the lookup belonging to each prose body's author.

#### Parameters

##### context

[`PublicProseContext`](PublicProseContext.md)

#### Returns

[`ReferenceLookup`](ReferenceLookup.md)

***

### messages

```ts
messages: readonly string[];
```

Defined in: [packages/index/src/public-model.ts:35](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L35)

Errors encountered while loading source or provider files.

***

### providers?

```ts
providers?: ReadonlyMap<string, ReferenceLookupScope>;
```

Defined in: [packages/index/src/reference-types.ts:93](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L93)

Provider candidate sets keyed by consumer-side ID; omit when the registry is unknown.

#### Inherited from

[`ReferenceLookup`](ReferenceLookup.md).[`providers`](ReferenceLookup.md#providers)

***

### workspace

```ts
workspace: ReferenceLookupScope;
```

Defined in: [packages/index/src/reference-types.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L91)

Candidate set used by unqualified and local source-qualified references.

#### Inherited from

[`ReferenceLookup`](ReferenceLookup.md).[`workspace`](ReferenceLookup.md#workspace)
