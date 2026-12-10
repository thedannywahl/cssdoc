# @cssdoc/config

`@cssdoc/config` — load a `cssdoc.json` file into an `@cssdoc/core` `CssDocConfiguration`, the way
`@microsoft/tsdoc-config` loads `tsdoc.json` into a `TSDocConfiguration`. Kept a separate package
because it pulls in Node (fs/path) and ajv, whereas `@cssdoc/core` is self-contained.

## Example

```ts
import { CssDocConfigFile } from "@cssdoc/config";
import { parseCssDocs } from "@cssdoc/core";

const configFile = CssDocConfigFile.loadForFolder(process.cwd());
const model = parseCssDocs(css, { configuration: configFile.toConfiguration() });
```

## Classes

- [CssDocConfigError](classes/CssDocConfigError.md)
- [CssDocConfigFile](classes/CssDocConfigFile.md)

## Interfaces

- [CssDocProject](interfaces/CssDocProject.md)
- [InheritanceConfig](interfaces/InheritanceConfig.md)
- [MembershipConfig](interfaces/MembershipConfig.md)
- [ProjectInputs](interfaces/ProjectInputs.md)
- [ProjectLintContext](interfaces/ProjectLintContext.md)
- [ProjectLoader](interfaces/ProjectLoader.md)
- [ProviderRef](interfaces/ProviderRef.md)
- [ResolvedProvider](interfaces/ResolvedProvider.md)
- [ResolvedProviders](interfaces/ResolvedProviders.md)
- [ResolvedRuleOverrideBlock](interfaces/ResolvedRuleOverrideBlock.md)
- [ResolveProvidersOptions](interfaces/ResolveProvidersOptions.md)
- [RuleOptionsConfig](interfaces/RuleOptionsConfig.md)
- [RuleOverrideBlock](interfaces/RuleOverrideBlock.md)
- [SinceFormatPattern](interfaces/SinceFormatPattern.md)

## Type Aliases

- [InheritancePolicy](type-aliases/InheritancePolicy.md)
- [SinceFormat](type-aliases/SinceFormat.md)

## Variables

- [CSSDOC\_CONFIG\_FILENAME](variables/CSSDOC_CONFIG_FILENAME.md)
- [CSSDOC\_CONFIG\_FILENAMES](variables/CSSDOC_CONFIG_FILENAMES.md)
- [cssDocSchema](variables/cssDocSchema.md)

## Functions

- [createConfigLoader](functions/createConfigLoader.md)
- [createProjectLoader](functions/createProjectLoader.md)
- [createProviderLoader](functions/createProviderLoader.md)
- [discoverProjectSources](functions/discoverProjectSources.md)
- [findConfigFile](functions/findConfigFile.md)
- [loadProject](functions/loadProject.md)
- [loadProjectInputs](functions/loadProjectInputs.md)
- [projectLintContext](functions/projectLintContext.md)
- [resolveProviders](functions/resolveProviders.md)
- [resolveProvidersOrThrow](functions/resolveProvidersOrThrow.md)
