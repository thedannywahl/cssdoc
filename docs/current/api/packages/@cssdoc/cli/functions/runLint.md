# Function: runLint()

```ts
function runLint(options): LintCliResult;
```

Defined in: [packages/cli/src/index.ts:336](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L336)

Run a programmatic lint invocation and return the report, counts, and suggested process status.

This function does not terminate the process or print the report. Quiet filtering happens before
counts and warning-limit evaluation. Errors or more than maxWarnings produce exitCode 1; -1
allows unlimited warnings. Use the executable when command-error formatting is also needed.

## Parameters

### options

[`LintCliOptions`](../interfaces/LintCliOptions.md)

Required input globs plus working directory, output, warning-limit, and fix options.

## Returns

[`LintCliResult`](../interfaces/LintCliResult.md)

Final per-file results, formatted output, error/warning counts, and exitCode 0 or 1.

## Throws

If lintFiles fails to read, parse, configure, resolve providers, or write fixes.

## Example

```ts
import { runLint } from "@cssdoc/cli";
const result = runLint({ globs: ["src/*.css"], format: "json", maxWarnings: 0 });
console.log(result.output);
process.exitCode = result.exitCode;
```
