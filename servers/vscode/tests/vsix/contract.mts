import { type } from "arktype";

/** Fields that identify the packaged extension and its bundled language server. */
const manifestDefinition = {
  name: "'cssdoc-vscode'",
  publisher: "'cssdoc'",
  version: "string.semver",
  engines: { vscode: "string" },
  cssdoc: { serverVersion: "string.semver" },
} as const;
/** Validate packaged metadata before installing executable extension code. */
export const VsixManifest: type.instantiate<typeof manifestDefinition> = type(manifestDefinition);

/** Inputs shared with the isolated extension host. */
const environmentDefinition = {
  CSSDOC_VSCODE_VERSION: "string.semver",
  CSSDOC_VSIX_VERSION: "string.semver",
  CSSDOC_SERVER_VERSION: "string.semver",
  CSSDOC_VSIX_TARGET: "string",
  CSSDOC_VSIX_EXTENSIONS: "string",
  CSSDOC_VSIX_REPORT: "string",
  CSSDOC_VSIX_DOCUMENT: "string",
  CSSDOC_VSIX_PACKAGE: "string",
} as const;
/** Reject absent test inputs rather than testing a machine-installed extension. */
export const VsixTestEnvironment: type.instantiate<typeof environmentDefinition> =
  type(environmentDefinition);

/** A unique hover assertion that built-in CSS providers can't satisfy. */
export const VSIX_PROBE_CSS =
  "/**\n * @component artifact-button - Verified packaged language server.\n * @stage beta\n * @group Form Controls\n * @element button {@profile phrasing} — Elements.\n * @remarks - The prose mention @component stays prose; see {@link artifact-button}.\n */\n.artifact-button { color: red; }\n";
