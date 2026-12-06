import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { downloadVerifiedNpmCandidates } from "./download-npm-candidates.mts";
import { candidateCheckout, packFixtureArchive } from "./fixtures/candidate-checkout.mjs";
import { packNpmCandidates } from "./npm-candidates.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn(),
}));
const directories = [];

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

async function fixture(change = {}) {
  const native = await vi.importActual("node:child_process");
  const root = candidateCheckout(native.execFileSync, directories);
  const context = {
    repository: "thedannywahl/cssdoc",
    workflow: ".github/workflows/ci.yml",
    branch: "release/1.0",
    event: "push",
    runId: 123,
    runAttempt: 2,
  };
  vi.mocked(execFileSync).mockImplementation((command, args, options) =>
    command === "vp"
      ? packFixtureArchive(native.execFileSync, args, options.cwd)
      : native.execFileSync(command, args, options),
  );
  packNpmCandidates(root, context);
  const output = join(root, ".release-artifacts/npm");
  const pointer = join(output, "candidates.json");
  const manifest = JSON.parse(readFileSync(pointer, "utf8"));
  const { sourceSha } = manifest;
  writeFileSync(pointer, JSON.stringify({ ...manifest, ...change.manifest }));
  if (change.extraFile) writeFileSync(join(output, "unexpected.txt"), "unexpected");
  if (change.corruptPackage) {
    writeFileSync(
      join(output, manifest.directory, manifest.artifacts[0].filename),
      "modified bytes",
    );
  }
  const zipPath = join(root, ".release-artifacts/artifact.zip");
  native.execFileSync("zip", ["-qr", zipPath, "."], { cwd: output });
  const zip = readFileSync(zipPath);
  const artifact = {
    id: 456,
    name: "npm-candidates-2",
    expired: false,
    digest: `sha256:${createHash("sha256").update(zip).digest("hex")}`,
    workflow_run: { id: 123, head_sha: sourceSha, head_branch: "release/1.0" },
    ...change.artifact,
  };
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    if (command !== "gh") return native.execFileSync(command, args, options);
    if (args[1].endsWith("/zip")) return zip;
    if (args[1].includes("/artifacts?")) {
      return JSON.stringify([{ artifacts: change.duplicates ? [artifact, artifact] : [artifact] }]);
    }
    if (args[1].includes("/jobs?")) {
      return JSON.stringify([
        { jobs: [{ name: "ci-gate", status: "completed", conclusion: "success" }] },
      ]);
    }
    return JSON.stringify({
      id: 123,
      run_attempt: 2,
      path: context.workflow,
      head_sha: sourceSha,
      head_branch: "release/1.0",
      event: "push",
      status: "completed",
      conclusion: "success",
      repository: { full_name: context.repository },
      head_repository: { full_name: context.repository },
      ...change.run,
    });
  });
  vi.mocked(execFileSync).mockClear();
  return { root, context, sourceSha, manifest, output };
}

test("downloads server-bound bytes and revalidates CI on every retry without repacking", async () => {
  const { root, context, sourceSha, manifest, output } = await fixture();
  for (let attempt = 0; attempt < 2; attempt++) {
    const candidates = downloadVerifiedNpmCandidates(root, context, sourceSha);
    try {
      expect(candidates.manifest).toEqual(manifest);

      for (const artifact of manifest.artifacts) {
        expect(readFileSync(join(candidates.directory, artifact.filename))).toEqual(
          readFileSync(join(output, manifest.directory, artifact.filename)),
        );
      }
    } finally {
      candidates.remove();
    }
  }

  expect(execFileSync.mock.calls.filter(([command]) => command === "gh")).toHaveLength(8);
  expect(execFileSync.mock.calls.some(([command]) => command === "vp")).toBe(false);
});

test.each([
  [{ artifact: { expired: true } }, "expired"],
  [{ duplicates: true }, "duplicate run-attempt"],
  [{ artifact: { name: "npm-candidates-1" } }, "Missing"],
  [
    {
      artifact: { workflow_run: { id: 124, head_sha: "a".repeat(40), head_branch: "release/1.0" } },
    },
    "different CI source",
  ],
  [{ artifact: { digest: `sha256:${"0".repeat(64)}` } }, "Actions digest"],
  [{ run: { conclusion: "failure" } }, "exact-source"],
  [{ manifest: { dirty: true } }, "clean CI provenance"],
  [{ manifest: { ci: undefined } }, "clean CI provenance"],
  [{ manifest: { sourceSha: "b".repeat(40) } }, "clean CI provenance"],
  [{ manifest: { directory: "../outside" } }, "Unsafe npm candidate directory"],
  [{ extraFile: true }, "ZIP members"],
  [{ corruptPackage: true }, "checksum mismatch"],
])("rejects incorrect evidence or bytes: %j", async (change, message) => {
  const { root, context, sourceSha } = await fixture(change);

  expect(() => downloadVerifiedNpmCandidates(root, context, sourceSha)).toThrow(message);
});
