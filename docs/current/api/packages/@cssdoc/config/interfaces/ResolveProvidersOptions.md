# Interface: ResolveProvidersOptions

Defined in: [packages/config/src/providers.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L32)

Options for provider resolution.

## Properties

### circularReferenceMode?

```ts
circularReferenceMode?: "ignore" | "error" | "first" | "warn" | "last";
```

Defined in: [packages/config/src/providers.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L43)

How to handle circular provider references when expanding globs:
- `"first"`: use first occurrence in dependency tree
- `"last"`: use last occurrence in dependency tree
- `"ignore"`: skip silently
- `"warn"`: log and continue (default)
- `"error"`: fail fast

***

### expandGlobs?

```ts
expandGlobs?: boolean;
```

Defined in: [packages/config/src/providers.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/providers.ts#L34)

Expand glob patterns in provider paths (e.g., `generated/*.css`). Default: true.
