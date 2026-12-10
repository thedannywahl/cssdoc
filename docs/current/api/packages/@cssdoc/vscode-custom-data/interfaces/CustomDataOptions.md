# Interface: CustomDataOptions

Defined in: [generators/vscode-custom-data/src/index.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L62)

Workspace documentation destinations for custom-data descriptions.

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [generators/vscode-custom-data/src/index.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L64)

Prefix for workspace documentation pages; defaults to `./`.

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [generators/vscode-custom-data/src/index.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L66)

Portable output slugs keyed by record reference.
