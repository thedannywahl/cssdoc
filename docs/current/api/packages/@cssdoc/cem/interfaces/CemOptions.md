# Interface: CemOptions

Defined in: [generators/cem/src/index.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/cem/src/index.ts#L62)

Options for manifest paths and documentation links.

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [generators/cem/src/index.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/cem/src/index.ts#L66)

Prefix for workspace documentation pages; defaults to `./`.

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [generators/cem/src/index.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/cem/src/index.ts#L68)

Portable output slugs keyed by record reference.

***

### path?

```ts
path?: string;
```

Defined in: [generators/cem/src/index.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/cem/src/index.ts#L64)

Module path; defaults to the index filename, then `styles.css`.
