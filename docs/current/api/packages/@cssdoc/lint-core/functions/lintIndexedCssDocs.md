# Function: lintIndexedCssDocs()

```ts
function lintIndexedCssDocs(css, options): Diagnostic[];
```

Defined in: [packages/lint-core/src/index.ts:162](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L162)

Run the shared authoring diagnostics and directives against an existing source index.

## Parameters

### css

`string`

Source corresponding to the index.

### options

[`IndexedLintOptions`](../interfaces/IndexedLintOptions.md)

Indexes, parser, and resolved lint policy.

## Returns

[`Diagnostic`](../../cssdoc/interfaces/Diagnostic.md)[]

Provider diagnostics, retaining their original spans and structured payloads.
