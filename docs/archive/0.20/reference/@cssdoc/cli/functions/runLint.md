# Function: runLint()

```ts
function runLint(options): LintCliResult;
```

Defined in: [packages/cli/src/index.ts:242](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L242)

Run `cssdoc lint`. Returns the process exit code (`0` clean, `1` on error-severity violations or a
`--max-warnings` overage).

## Parameters

### options

[`LintCliOptions`](../interfaces/LintCliOptions.md)

## Returns

[`LintCliResult`](../interfaces/LintCliResult.md)
