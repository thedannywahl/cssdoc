# Function: cssValueSites()

```ts
function cssValueSites(css, options?): CssValueSites;
```

Defined in: [packages/index/src/values.ts:119](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/values.ts#L119)

Extract custom-property assignments (`--name: value`) and `var(--name, fallback)` references from
CSS. Parsing lives here — the CSS-parsing package — so the linters and the language server share one
extractor for the value-validation rules.

## Parameters

### css

`string`

The CSS source.

### options?

An optional CSS parser; defaults to PostCSS.

#### parse?

(`css`) => `Root_`

## Returns

[`CssValueSites`](../interfaces/CssValueSites.md)

The assignments and `var(…)` usages found.
