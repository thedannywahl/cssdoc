import { expect, test } from "vite-plus/test";

import { VsixEvidence } from "./vsix-evidence.mts";

const evidence = {
  vscodeVersion: "1.125.0",
  version: "0.20.1001",
  serverVersion: "1.0.0",
  installed: true,
  hover: true,
  sha256: "a".repeat(64),
};

test("accepts evidence for a successful installed host and hover check", () => {
  expect(VsixEvidence.assert(evidence)).toEqual(evidence);
});

test.each([
  { installed: false },
  { hover: false },
  { sha256: "a".repeat(63) },
  { sha256: "g".repeat(64) },
  { serverVersion: "not-a-version" },
  { vscodeVersion: "" },
])("rejects incomplete or malformed installed-host evidence: %j", (change) => {
  expect(VsixEvidence.allows({ ...evidence, ...change })).toBe(false);
});
