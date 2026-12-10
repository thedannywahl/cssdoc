# Interface: JsonProjectionOptions

Defined in: [emitters/json/src/index.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L41)

Privacy options for JSON output.

## Extended by

- [`WriteJsonOptions`](WriteJsonOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/json/src/index.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L52)

Active inline-tag vocabulary.

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/json/src/index.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L43)

Include internal records.

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/json/src/index.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L45)

Include private authoring content without projecting links.

***

### lookupFor?

```ts
lookupFor?: (context) => ReferenceLookup;
```

Defined in: [emitters/json/src/index.ts:50](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L50)

Provide a lookup for each prose field's original source. Without one, the supplied entries
form the complete workspace snapshot.

#### Parameters

##### context

[`PublicProseContext`](../../cssdoc/interfaces/PublicProseContext.md)

#### Returns

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)
