import { expect, test } from "vite-plus/test";

import { VsixEvidence } from "./vsix-evidence.mts";

const evidence = {
  vscodeVersion: "1.125.0",
  version: "0.20.1001",
  serverVersion: "1.0.0",
  installed: true,
  hover: true,
  semanticTokens: true,
  target: "linux-x64",
  sha256: "a".repeat(64),
};

test("accepts evidence for a successful installed host, hover, and semantic-token check", () => {
  expect(VsixEvidence.assert(evidence)).toEqual(evidence);
});

test("requires a target for installed-host evidence", () => {
  const legacyEvidence = {
    vscodeVersion: evidence.vscodeVersion,
    version: evidence.version,
    serverVersion: evidence.serverVersion,
    installed: evidence.installed,
    hover: evidence.hover,
    target: evidence.target,
    sha256: evidence.sha256,
  };

  expect(VsixEvidence.assert(legacyEvidence)).toEqual(legacyEvidence);
});

test.each([
  { installed: false },
  { hover: false },
  { semanticTokens: false },
  { sha256: "a".repeat(63) },
  { sha256: "g".repeat(64) },
  { serverVersion: "not-a-version" },
  { vscodeVersion: "" },
  { target: "unsupported-platform" },
])("rejects incomplete or malformed installed-host evidence: %j", (change) => {
  expect(VsixEvidence.allows({ ...evidence, ...change })).toBe(false);
});
