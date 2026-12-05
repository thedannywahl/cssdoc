# Interface: ProviderRef

Defined in: [packages/config/src/CssDocConfigFile.ts:100](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L100)

An upstream cssdoc provider this config consumes. `path` points at the provider's published model
(`model.json`, the JSON emitter's output) or a source stylesheet (`.css`/`.scss`/…) — resolved
relative to this file for `.`-paths, else via Node resolution (so a package specifier works).
`baseHref` prefixes links to the provider's rendered doc pages (`<baseHref><name>.md`).

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:104](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L104)

Prefix for links to the provider's rendered pages.

***

### path

```ts
path: string;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:102](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L102)

Model or stylesheet path, resolved relative to this config or as a package specifier.

***

### prefix?

```ts
prefix?: object;
```

Defined in: [packages/config/src/CssDocConfigFile.ts:115](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/config/src/CssDocConfigFile.ts#L115)

Rewrite the provider's base-class prefix before merging its records — for a provider published
under one prefix spelling (e.g. a published `vendor-`) but consumed under a different one. `from`
matches the START of each class name (no leading `.`/`^` needed): a literal string by default, or
— when `isRegExp` is true — a regex source (anchored, so it always matches from the start; keep
it to valid CSS identifier characters). `to` is the literal replacement text, used **verbatim** —
no separator like `-` is added or assumed — so `{ from: "vendor-", to: "i" }` turns
`.vendor-alert` into `.ialert`, and `{ from: "vendor-", to: "" }` (or omitting `to`) strips it to
a bare `.alert`. Omit `prefix` entirely to use the provider's classes exactly as published.

#### from

```ts
from: string;
```

Prefix to match, or regex source when `isRegExp` is enabled.

#### isRegExp?

```ts
isRegExp?: boolean;
```

Treat `from` as a regex source anchored at the start; defaults to `false`.

#### to?

```ts
to?: string;
```

Literal replacement; defaults to an empty string.
