# Interface: LintCliResult

Defined in: [packages/cli/src/index.ts:43](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L43)

Output, per-file violations, counts, and exit code from a CLI lint run.

## Properties

### errorCount

```ts
errorCount: number;
```

Defined in: [packages/cli/src/index.ts:51](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L51)

Number of reported error-severity violations.

***

### exitCode

```ts
exitCode: number;
```

Defined in: [packages/cli/src/index.ts:45](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L45)

`1` for errors or a warning-limit overage, otherwise `0`.

***

### output

```ts
output: string;
```

Defined in: [packages/cli/src/index.ts:47](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L47)

Formatted report.

***

### results

```ts
results: FileResult[];
```

Defined in: [packages/cli/src/index.ts:49](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L49)

Results for each matched file after quiet filtering, if enabled.

***

### warningCount

```ts
warningCount: number;
```

Defined in: [packages/cli/src/index.ts:53](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L53)

Number of reported warning-severity violations.
