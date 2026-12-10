# Function: projectLintContext()

```ts
function projectLintContext(
   project, 
   config, 
   file, 
   completeSource?
): ProjectLintContext;
```

Defined in: [packages/config/src/project/load.ts:54](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L54)

Select project context for a linted file, excluding its own records from sibling entries.

Set `completeSource` to false for partial embedded fragments that can't replace a whole host file.

## Parameters

### project

[`CssDocProject`](../interfaces/CssDocProject.md)

Project resolved with the current source override when available.

### config

[`CssDocConfigFile`](../classes/CssDocConfigFile.md)

Governing configuration.

### file

`string` \| `undefined`

Absolute source filename, when available.

### completeSource?

`boolean` = `true`

Whether the project index represents the whole current source.

## Returns

[`ProjectLintContext`](../interfaces/ProjectLintContext.md)

Inputs for the shared lint pipeline.
