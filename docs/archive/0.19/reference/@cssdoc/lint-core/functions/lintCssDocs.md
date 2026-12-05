# Function: lintCssDocs()

```ts
function lintCssDocs(css, options?): Violation[];
```

Defined in: [packages/lint-core/src/index.ts:147](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/lint-core/src/index.ts#L147)

Check a CSS string for doc-comment-hygiene problems.

## Parameters

### css

`string`

The CSS source.

### options?

[`LintOptions`](../interfaces/LintOptions.md) = `{}`

[LintOptions](../interfaces/LintOptions.md).

## Returns

[`Violation`](../interfaces/Violation.md)[]

The violations found.
