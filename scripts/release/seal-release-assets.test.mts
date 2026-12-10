import { execFileSync } from "node:child_process";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { downloadCiArtifact } from "./ci-artifact.mts";
import { materializeNpmCandidates } from "./download-npm-candidates.mts";
import { releaseAssetVersions } from "./release-assets.mts";
import { sealReleaseAssets } from "./seal-release-assets.mts";

vi.mock(import("node:child_process"), () => ({ execFileSync: vi.fn<() => never>() }));
vi.mock(import("./ci-artifact.mts"), async (original) => ({
  ...(await original()),
  downloadCiArtifact: vi.fn<typeof downloadCiArtifact>(),
}));
vi.mock(import("./download-npm-candidates.mts"), async (original) => ({
  ...(await original()),
  materializeNpmCandidates: vi.fn<typeof materializeNpmCandidates>(),
}));
vi.mock(import("./release-assets.mts"), async (original) => ({
  ...(await original()),
  releaseAssetVersions: vi.fn<typeof releaseAssetVersions>(),
}));

const sourceSha = "a".repeat(40);
const context = {
  repository: "thedannywahl/cssdoc" as const,
  workflow: ".github/workflows/ci.yml" as const,
  branch: "release/1.0",
  event: "push" as const,
  runId: 123,
  runAttempt: 2,
};
const npm = {
  schemaVersion: 1 as const,
  sourceSha,
  dirty: false,
  node: "v26.0.0",
  platform: "linux",
  architecture: "x64",
  directory: "packages",
  artifacts: [],
  ci: context,
};

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  vi.mocked(downloadCiArtifact).mockReset();
  vi.mocked(materializeNpmCandidates).mockReset();
  vi.mocked(releaseAssetVersions).mockReset();
});

test("rejects pull request producers before reading source or downloading", () => {
  expect(() => sealReleaseAssets("/checkout", { ...context, event: "pull_request" })).toThrow(
    "branch-produced",
  );
  expect(execFileSync).not.toHaveBeenCalled();
  expect(downloadCiArtifact).not.toHaveBeenCalled();
});

test.each([{ dirty: true }, { sourceSha: "b".repeat(40) }, { ci: { ...context, runAttempt: 1 } }])(
  "rejects mismatched npm producer evidence before downloading other assets: %j",
  (change) => {
    vi.mocked(execFileSync).mockReturnValue(sourceSha);
    vi.mocked(releaseAssetVersions).mockReturnValue({
      version: "1.0.0",
      editorVersion: "0.20.1001",
      vscodeVersion: "1.125.0",
    });
    vi.mocked(downloadCiArtifact).mockReturnValue("npm.zip");
    vi.mocked(materializeNpmCandidates).mockReturnValue({ ...npm, ...change });

    expect(() => sealReleaseAssets("/checkout", context)).toThrow("clean CI evidence");
    expect(downloadCiArtifact).toHaveBeenCalledOnce();
    expect(vi.mocked(downloadCiArtifact).mock.calls[0][2]).toBe("npm-candidates");
  },
);
