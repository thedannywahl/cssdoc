# Function: lintFiles()

```ts
function lintFiles(
   globs, 
   cwd, 
   options?
): FileResult[];
```

Defined in: [packages/cli/src/index.ts:208](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L208)

Lint selected files against their governing projects, optionally applying deterministic fixes.

Each source uses its nearest config, declared providers, and project siblings. Missing config
keeps reference scope incomplete. Supported embedded hosts are projected with original positions.
With fix enabled, accepted nonoverlapping edits are written and the changed file is linted again;
this operation is not a dry run. Configuration/project caches are scoped to this invocation.

## Parameters

### globs

`string`[]

Paths/globs interpreted by resolveFiles.

### cwd

`string`

Directory for resolving inputs and reporting relative filenames.

### options?

`Pick`\<[`LintCliOptions`](../interfaces/LintCliOptions.md), `"fix"`\> = `{}`

Enable fix to write deterministic scaffold repairs before collecting final results.

## Returns

[`FileResult`](../interfaces/FileResult.md)[]

One result per selected file, sorted by filename, including files with no violations.

## Throws

If reading/parsing a source, loading config/providers, or writing a repair fails.
