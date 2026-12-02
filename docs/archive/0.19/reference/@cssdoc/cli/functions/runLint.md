# Function: runLint()

```ts
function runLint(options): LintCliResult;
```

Defined in: [packages/cli/src/index.ts:228](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/cli/src/index.ts#L228)

Run `cssdoc lint`. Returns the process exit code (`0` clean, `1` on error-severity violations or a
`--max-warnings` overage).

## Parameters

### options

[`LintCliOptions`](../interfaces/LintCliOptions.md)

## Returns

[`LintCliResult`](../interfaces/LintCliResult.md)
