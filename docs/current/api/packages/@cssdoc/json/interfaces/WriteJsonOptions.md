# Interface: WriteJsonOptions

Defined in: [emitters/json/src/index.ts:106](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L106)

Options for [writeJson](../functions/writeJson.md).

## Extends

- `Omit`\<[`ModelInput`](../../html/interfaces/ModelInput.md), `"css"`\>
- [`JsonProjectionOptions`](JsonProjectionOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/embedded/dist/index.d.mts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L83)

Tag configuration used when parsing CSS.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`configuration`](../../html/interfaces/ModelInput.md#configuration)

***

### css?

```ts
css?: string;
```

Defined in: [emitters/json/src/index.ts:108](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L108)

One CSS source; omit when passing a project or entries.

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [emitters/json/src/index.ts:116](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L116)

Explicit portable output slugs keyed by record reference.

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [packages/embedded/dist/index.d.mts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L89)

Stylesheet dialect used to select the parser. Defaults to CSS.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`dialect`](../../html/interfaces/ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [packages/embedded/dist/index.d.mts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L81)

Parsed entries; when supplied, they take precedence over source and parser options.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`entries`](../../html/interfaces/ModelInput.md#entries)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/json/src/index.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L43)

Include internal records.

#### Inherited from

[`JsonProjectionOptions`](JsonProjectionOptions.md).[`includeInternal`](JsonProjectionOptions.md#includeinternal)

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/json/src/index.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L45)

Include private authoring content without projecting links.

#### Inherited from

[`JsonProjectionOptions`](JsonProjectionOptions.md).[`includePrivate`](JsonProjectionOptions.md#includeprivate)

***

### lang?

```ts
lang?: "css" | EmbeddedHost;
```

Defined in: [packages/embedded/dist/index.d.mts:87](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L87)

Non-CSS hosts extract embedded CSS first. Defaults to CSS.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`lang`](../../html/interfaces/ModelInput.md#lang)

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

#### Inherited from

[`JsonProjectionOptions`](JsonProjectionOptions.md).[`lookupFor`](JsonProjectionOptions.md#lookupfor)

***

### outDir

```ts
outDir: string;
```

Defined in: [emitters/json/src/index.ts:112](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L112)

The output directory (created if missing).

***

### perRecord?

```ts
perRecord?: boolean;
```

Defined in: [emitters/json/src/index.ts:114](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L114)

Also write versioned files per record under `records/`, plus an `index.json` (default `false`).

***

### project?

```ts
project?: ResolvedProject;
```

Defined in: [emitters/json/src/index.ts:110](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L110)

Resolved authoring project from `@cssdoc/config`.

***

### schema?

```ts
schema?: boolean;
```

Defined in: [emitters/json/src/index.ts:118](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L118)

Also write the model JSON Schema as `model.schema.json` (default `false`).

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/embedded/dist/index.d.mts:85](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L85)

Portable source key recorded on parsed entries.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`sourceKey`](../../html/interfaces/ModelInput.md#sourcekey)
