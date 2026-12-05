# Interface: LintCliOptions

Defined in: [packages/cli/src/index.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L24)

## Properties

### cwd?

```ts
cwd?: string;
```

Defined in: [packages/cli/src/index.ts:34](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L34)

***

### fix?

```ts
fix?: boolean;
```

Defined in: [packages/cli/src/index.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L33)

Apply deterministic autofixes before reporting.

***

### format?

```ts
format?: OutputFormat;
```

Defined in: [packages/cli/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L27)

***

### globs

```ts
globs: string[];
```

Defined in: [packages/cli/src/index.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L26)

Positional glob patterns / file paths.

***

### maxWarnings?

```ts
maxWarnings?: number;
```

Defined in: [packages/cli/src/index.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L31)

Fail if more than this many warnings are reported (`-1`, the default, means unlimited).

***

### quiet?

```ts
quiet?: boolean;
```

Defined in: [packages/cli/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L29)

Suppress warning-severity violations from the report (they never fail the run on their own).
