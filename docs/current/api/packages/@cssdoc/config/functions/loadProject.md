# Function: loadProject()

```ts
function loadProject(config, options?): CssDocProject;
```

Defined in: [packages/config/src/project/load.ts:127](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L127)

Load the project's authoring records and resolve cross-source prose and relationships.

Source discovery uses the effective config directory and sources list. Provider availability is
retained; inheritance, membership, and inline links use their original source scopes. Records
include private content. Pass the project to an emitter for visibility-aware publication instead
of extracting arrays and losing lookupFor. Check messages/completeness before using partial results.

## Parameters

### config

[`CssDocConfigFile`](../classes/CssDocConfigFile.md)

Governing configuration loaded through CssDocConfigFile.

### options?

Optional global/local modifier precedence override for this load.

#### globalPrecedence?

`"base"` \| `"global"`

## Returns

[`CssDocProject`](../interfaces/CssDocProject.md)

Source/provider indexes, effective configuration, loading/link diagnostics, and lookupFor.

## Throws

If discovery or safe provenance mapping fails. Other loading errors may be returned in
messages; output adapters reject such incomplete projects.

## Example

```ts
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
const project = loadProject(CssDocConfigFile.loadFile("cssdoc.json"));
console.log(project.messages);
```
