# Function: resolveFiles()

```ts
function resolveFiles(globs, cwd): string[];
```

Defined in: [packages/cli/src/index.ts:134](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L134)

Expand lint input paths/globs into a stable list of absolute filenames.

Patterns resolve from cwd and duplicate matches are removed. The nearest Git root's .gitignore
is applied; nested ignore files are not loaded, and dependency directories are always excluded.
Selection does not validate CSS syntax or load project configuration.

## Parameters

### globs

`string`[]

Paths or Node glob patterns, preferably passed without shell expansion.

### cwd

`string`

Directory used to resolve input patterns and locate the enclosing Git root.

## Returns

`string`[]

Deduplicated absolute paths in sorted order; an unmatched pattern contributes no paths.

## Throws

If directory traversal or reading the root ignore file fails.
