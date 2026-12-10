# Interface: CssDocInlineMetadataOptions

Defined in: [packages/core/src/configuration.ts:42](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L42)

Header-metadata behavior for a custom inline tag.

## Properties

### argument

```ts
argument: CssDocInlineMetadataArgument;
```

Defined in: [packages/core/src/configuration.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L46)

Whether header metadata accepts no argument, any optional argument, or requires one.

***

### parents

```ts
parents: readonly string[];
```

Defined in: [packages/core/src/configuration.ts:44](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/configuration.ts#L44)

Canonical parent block tags that may contain this inline tag as metadata.
