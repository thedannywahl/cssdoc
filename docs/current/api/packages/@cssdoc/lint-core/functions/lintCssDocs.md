# Function: lintCssDocs()

```ts
function lintCssDocs(css, options?): Violation[];
```

Defined in: [packages/lint-core/src/index.ts:346](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L346)

Check a CSS string for doc-comment hygiene and registered-property value problems. Inline cssdoc
directives filter the resulting diagnostics. Parse errors from the selected CSS parser propagate.

## Parameters

### css

`string`

The CSS source.

### options?

[`LintOptions`](../interfaces/LintOptions.md) = `{}`

Parser, rule severity, naming, and provider options.

## Returns

[`Violation`](../interfaces/Violation.md)[]

Enabled violations, with 1-based lines and source spans when available.
