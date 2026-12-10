# Interface: ReferenceLookupScope

Defined in: [packages/index/src/reference-types.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L79)

A lookup scope and whether its candidate set is complete.

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [packages/index/src/reference-types.ts:85](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L85)

Consumer-configured page URL prefix for a provider, when supplied.

***

### complete

```ts
complete: boolean;
```

Defined in: [packages/index/src/reference-types.ts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L83)

False if loading or analysis left the candidate set incomplete.

***

### sources

```ts
sources: readonly ReferenceSource[];
```

Defined in: [packages/index/src/reference-types.ts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L81)

Indexed sources available in this scope.
