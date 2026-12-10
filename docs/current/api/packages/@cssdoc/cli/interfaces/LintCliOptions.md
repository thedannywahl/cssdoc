# Interface: LintCliOptions

Defined in: [packages/cli/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L28)

Input paths and reporting options for a CLI lint run.

## Properties

### cwd?

```ts
cwd?: string;
```

Defined in: [packages/cli/src/index.ts:40](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L40)

Working directory for resolving paths; defaults to the process working directory.

***

### fix?

```ts
fix?: boolean;
```

Defined in: [packages/cli/src/index.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L38)

Apply deterministic autofixes before reporting.

***

### format?

```ts
format?: OutputFormat;
```

Defined in: [packages/cli/src/index.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L32)

Report format; defaults to `pretty`.

***

### globs

```ts
globs: string[];
```

Defined in: [packages/cli/src/index.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L30)

Positional glob patterns / file paths.

***

### maxWarnings?

```ts
maxWarnings?: number;
```

Defined in: [packages/cli/src/index.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L36)

Fail if more than this many warnings are reported (`-1`, the default, means unlimited).

***

### quiet?

```ts
quiet?: boolean;
```

Defined in: [packages/cli/src/index.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L34)

Suppress warning-severity violations from the report (they never fail the run on their own).
