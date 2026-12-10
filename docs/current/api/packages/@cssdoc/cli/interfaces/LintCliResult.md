# Interface: LintCliResult

Defined in: [packages/cli/src/index.ts:44](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L44)

Output, per-file violations, counts, and exit code from a CLI lint run.

## Properties

### errorCount

```ts
errorCount: number;
```

Defined in: [packages/cli/src/index.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L52)

Number of reported error-severity violations.

***

### exitCode

```ts
exitCode: number;
```

Defined in: [packages/cli/src/index.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L46)

`1` for errors or a warning-limit overage, otherwise `0`.

***

### output

```ts
output: string;
```

Defined in: [packages/cli/src/index.ts:48](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L48)

Formatted report.

***

### results

```ts
results: FileResult[];
```

Defined in: [packages/cli/src/index.ts:50](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L50)

Results for each matched file after quiet filtering, if enabled.

***

### warningCount

```ts
warningCount: number;
```

Defined in: [packages/cli/src/index.ts:54](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L54)

Number of reported warning-severity violations.
