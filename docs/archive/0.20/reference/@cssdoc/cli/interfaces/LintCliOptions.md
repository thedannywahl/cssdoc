# Interface: LintCliOptions

Defined in: [packages/cli/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L27)

Input paths and reporting options for a CLI lint run.

## Properties

### cwd?

```ts
cwd?: string;
```

Defined in: [packages/cli/src/index.ts:39](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L39)

Working directory for resolving paths; defaults to the process working directory.

***

### fix?

```ts
fix?: boolean;
```

Defined in: [packages/cli/src/index.ts:37](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L37)

Apply deterministic autofixes before reporting.

***

### format?

```ts
format?: OutputFormat;
```

Defined in: [packages/cli/src/index.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L31)

Report format; defaults to `pretty`.

***

### globs

```ts
globs: string[];
```

Defined in: [packages/cli/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L29)

Positional glob patterns / file paths.

***

### maxWarnings?

```ts
maxWarnings?: number;
```

Defined in: [packages/cli/src/index.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L35)

Fail if more than this many warnings are reported (`-1`, the default, means unlimited).

***

### quiet?

```ts
quiet?: boolean;
```

Defined in: [packages/cli/src/index.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L33)

Suppress warning-severity violations from the report (they never fail the run on their own).
