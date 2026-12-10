import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { assertArtifactZip, downloadCiArtifact } from "./ci-artifact.mts";

vi.mock(import("node:child_process"), () => ({ execFileSync: vi.fn<() => never>() }));
vi.mock(import("node:fs"), async (original) => ({
  ...(await original()),
  writeFileSync: vi.fn<typeof writeFileSync>(),
}));

const source = "a".repeat(40);
const context = {
  repository: "thedannywahl/cssdoc" as const,
  runId: 123,
  runAttempt: 2,
  branch: "release/1.0",
};
const bytes = Buffer.from("artifact bytes");
const artifact = {
  id: 456,
  name: "release-assets-2",
  expired: false,
  digest: `sha256:${createHash("sha256").update(bytes).digest("hex")}`,
  workflow_run: { id: 123, head_sha: source, head_branch: context.branch },
};

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  vi.mocked(writeFileSync).mockReset();
});

test("downloads the exact attempt and writes only digest-verified bytes exclusively", () => {
  vi.mocked(execFileSync)
    .mockReturnValueOnce(JSON.stringify([{ artifacts: [artifact] }]))
    .mockReturnValueOnce(bytes);

  expect(downloadCiArtifact(context, source, "release-assets", "/checkout")).toBe(
    "/checkout/release-assets.zip",
  );
  expect(writeFileSync).toHaveBeenCalledWith("/checkout/release-assets.zip", bytes, { flag: "wx" });
  expect(vi.mocked(execFileSync).mock.calls[1][1]).toEqual([
    "api",
    "repos/thedannywahl/cssdoc/actions/artifacts/456/zip",
  ]);
});

test.each([
  [[artifact, artifact], "duplicate"],
  [[{ ...artifact, name: "release-assets-1" }], "Missing"],
  [[{ ...artifact, expired: true }], "expired"],
  [[{ ...artifact, workflow_run: { ...artifact.workflow_run, head_branch: "main" } }], "CI source"],
  [[{ ...artifact, digest: `sha256:${"0".repeat(64)}` }], "Actions digest"],
])("rejects untrusted artifact identity or bytes: %j", (artifacts, message) => {
  vi.mocked(execFileSync)
    .mockReturnValueOnce(JSON.stringify([{ artifacts }]))
    .mockReturnValueOnce(bytes);

  expect(() => downloadCiArtifact(context, source, "release-assets", "/checkout")).toThrow(message);
  expect(writeFileSync).not.toHaveBeenCalled();
});

test.each(["assets/\nassets/file.txt\nmanifest.json\n", "assets/file.txt\nmanifest.json\n"])(
  "accepts exact ZIP inventory including optional parents: %j",
  (listing) => {
    vi.mocked(execFileSync).mockReturnValue(listing);

    expect(() =>
      assertArtifactZip("archive.zip", ["assets/file.txt", "manifest.json"]),
    ).not.toThrow();
  },
);

test.each([
  "assets/file.txt\nassets/file.txt\nmanifest.json\n",
  "assets/file.txt\nmanifest.json\n../escape\n",
  "assets/file.txt\n",
])("rejects unsafe ZIP inventories: %j", (listing) => {
  vi.mocked(execFileSync).mockReturnValue(listing);

  expect(() => assertArtifactZip("archive.zip", ["assets/file.txt", "manifest.json"])).toThrow(
    "artifact ZIP members",
  );
});
