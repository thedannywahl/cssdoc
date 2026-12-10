# Interface: PublicModelOptions

Defined in: [packages/index/src/public-model.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L62)

Options for projecting a public model.

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/index/src/public-model.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L68)

Configuration used to recognize inline tags.

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [packages/index/src/public-model.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L70)

Retain internal records, while still removing their private content.

***

### literalText?

```ts
literalText?: (text, mode, path) => string;
```

Defined in: [packages/index/src/public-model.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L74)

Encode a literal private-link label for a specific renderer. Omit to retain plain model text.

#### Parameters

##### text

`string`

##### mode

`"plain"` \| `"markdown"`

##### path

`string`

#### Returns

`string`

***

### lookupFor

```ts
lookupFor: (context) => ReferenceLookup;
```

Defined in: [packages/index/src/public-model.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L64)

Resolve each field in the lookup belonging to its original source.

#### Parameters

##### context

[`PublicProseContext`](PublicProseContext.md)

#### Returns

[`ReferenceLookup`](ReferenceLookup.md)

***

### proseLookupFor?

```ts
proseLookupFor?: (context) => ReferenceLookup;
```

Defined in: [packages/index/src/public-model.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L66)

Override the lookup used for inline prose links.

#### Parameters

##### context

[`PublicProseContext`](PublicProseContext.md)

#### Returns

[`ReferenceLookup`](ReferenceLookup.md)
