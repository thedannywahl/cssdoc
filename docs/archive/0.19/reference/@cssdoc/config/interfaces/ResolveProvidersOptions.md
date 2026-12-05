# Interface: ResolveProvidersOptions

Defined in: [packages/config/src/providers.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/config/src/providers.ts#L22)

Options for provider resolution.

## Properties

### circularReferenceMode?

```ts
circularReferenceMode?: "ignore" | "warn" | "error" | "first" | "last";
```

Defined in: [packages/config/src/providers.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/config/src/providers.ts#L33)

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

Defined in: [packages/config/src/providers.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/config/src/providers.ts#L24)

Expand glob patterns in provider paths (e.g., `generated/*.css`). Default: true.
