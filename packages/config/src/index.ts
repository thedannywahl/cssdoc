/**
 * `@cssdoc/config` — load a `cssdoc.json` file into an `@cssdoc/core` `CssDocConfiguration`, the way
 * `@microsoft/tsdoc-config` loads `tsdoc.json` into a `TSDocConfiguration`. Kept a separate package
 * because it pulls in Node (fs/path) and ajv, whereas `@cssdoc/core` is self-contained.
 *
 * @example
 * ```ts
 * import { CssDocConfigFile } from "@cssdoc/config";
 * import { parseCssDocs } from "@cssdoc/core";
 *
 * const configFile = CssDocConfigFile.loadForFolder(process.cwd());
 * const model = parseCssDocs(css, { configuration: configFile.toConfiguration() });
 * ```
 *
 * @module \@cssdoc/config
 */
export {
  CssDocConfigFile,
  findConfigFile,
  CSSDOC_CONFIG_FILENAME,
  CSSDOC_CONFIG_FILENAMES,
  type ProviderRef,
  type ResolvedRuleOverrideBlock,
  type RuleOverrideBlock,
  type InheritanceConfig,
  type InheritancePolicy,
  type MembershipConfig,
  type RuleOptionsConfig,
  type SinceFormat,
  type SinceFormatPattern,
} from "./CssDocConfigFile.ts";
export {
  resolveProviders,
  resolveProvidersOrThrow,
  createProviderLoader,
  type ResolveProvidersOptions,
  type ResolvedProviders,
  type ResolvedProvider,
} from "./providers.ts";
export { createConfigLoader, CssDocConfigError } from "./config/loader.ts";
export { cssDocSchema } from "./schema.ts";
export { discoverProjectSources } from "./project/sources.ts";
export {
  loadProjectInputs,
  type ProjectEmbeddedOptions,
  type ProjectInputs,
} from "./project/inputs.ts";
export {
  createProjectLoader,
  loadProject,
  projectLintContext,
  type CssDocProject,
  type ProjectLintContext,
  type ProjectLoader,
  type ProjectParsingOptions,
} from "./project/load.ts";
