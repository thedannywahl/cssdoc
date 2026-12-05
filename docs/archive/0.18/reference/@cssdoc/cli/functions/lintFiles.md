# Function: lintFiles()

```ts
function lintFiles(
   globs, 
   cwd, 
   options?
): FileResult[];
```

Defined in: [packages/cli/src/index.ts:160](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/cli/src/index.ts#L160)

Lint every file the globs resolve to, using each file's own nearest `cssdoc.jsonc`.

## Parameters

### globs

`string`[]

### cwd

`string`

### options?

`Pick`\<[`LintCliOptions`](../interfaces/LintCliOptions.md), `"fix"`\> = `{}`

## Returns

[`FileResult`](../interfaces/FileResult.md)[]
