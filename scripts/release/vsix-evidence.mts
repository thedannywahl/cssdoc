import { type } from "arktype";

/** Hash-bound proof written only after the actual installed editor and server checks succeed. */
const evidenceDefinition = {
  vscodeVersion: "string.semver",
  version: "string.semver",
  serverVersion: "string.semver",
  installed: "true",
  hover: "true",
  semanticTokens: "true?",
  sha256: "string.hex == 64",
} as const;

/** Shared by the installed-host checker and release asset verification. */
export const VsixEvidence: type.instantiate<typeof evidenceDefinition> = type(evidenceDefinition);
