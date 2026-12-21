import { execFileSync } from "node:child_process";
import type * as ChildProcess from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { downloadVerifiedNpmCandidates } from "./download-npm-candidates.mts";
import { downloadVerifiedReleaseAssets } from "./download-release-assets.mts";
import { sealedCheckout } from "./fixtures/sealed-checkout.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));
const directories: string[] = [];

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

type FixtureChange = {
  sealed?: Record<string, unknown>;
  manifest?: Record<string, unknown>;
  extraFile?: boolean;
  corruptPackage?: boolean;
  artifact?: Record<string, unknown>;
  duplicates?: boolean;
  run?: Record<string, unknown>;
};

async function fixture(change: FixtureChange = {}) {
  const native = await vi.importActual<typeof ChildProcess>("node:child_process");
  const executeFixture = (command: string, args: string[], options?: { cwd?: string }) =>
    native.execFileSync(command, args, { ...options, encoding: "utf8" });
  const {
    root,
    context,
    sourceSha,
    manifest: sealed,
    output,
  } = sealedCheckout(executeFixture, directories);
  const manifest = sealed.npm;
  writeFileSync(
    join(output, "release-manifest.json"),
    JSON.stringify({
      ...sealed,
      ...change.sealed,
      npm: { ...manifest, ...change.manifest },
    }),
  );
  if (change.extraFile) writeFileSync(join(output, "unexpected.txt"), "unexpected");
  if (change.corruptPackage) {
    writeFileSync(join(output, manifest.artifacts[0].filename), "modified bytes");
  }
  const zipPath = join(root, ".release-artifacts/artifact.zip");
  native.execFileSync("zip", ["-qr", zipPath, "."], { cwd: output });
  const zip = readFileSync(zipPath);
  const artifact = {
    id: 456,
    name: "release-assets-2",
    expired: false,
    digest: `sha256:${createHash("sha256").update(zip).digest("hex")}`,
    workflow_run: { id: 123, head_sha: sourceSha, head_branch: "release/1.0" },
    ...change.artifact,
  };
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    const argv = args ?? [];
    if (command !== "gh") return native.execFileSync(command, argv, options);
    if (argv[1]?.endsWith("/zip")) return zip;
    if (argv[1]?.includes("/artifacts?")) {
      return JSON.stringify([{ artifacts: change.duplicates ? [artifact, artifact] : [artifact] }]);
    }
    if (argv[1]?.includes("/jobs?")) {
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
          readFileSync(join(output, artifact.filename)),
        );
      }
    } finally {
      candidates.remove();
    }
  }

  expect(vi.mocked(execFileSync).mock.calls.filter(([command]) => command === "gh")).toHaveLength(
    8,
  );
  expect(vi.mocked(execFileSync).mock.calls.some(([command]) => command === "vp")).toBe(false);
});

test("returns the full authorized release manifest and removes extracted files on disposal", async () => {
  const { root, context, sourceSha, output, manifest } = await fixture();
  const assets = downloadVerifiedReleaseAssets(root, context, sourceSha);
  const { directory } = assets;

  expect(assets.manifest.npm).toEqual(manifest);
  expect(readFileSync(join(directory, "cssdoc-linux-x64.vsix"))).toEqual(
    readFileSync(join(output, "cssdoc-linux-x64.vsix")),
  );

  assets.remove();

  expect(() => readFileSync(join(directory, "cssdoc-linux-x64.vsix"))).toThrow("ENOENT");
});

test.each([
  [{ artifact: { expired: true } }, "expired"],
  [{ duplicates: true }, "duplicate run-attempt"],
  [{ artifact: { name: "release-assets-1" } }, "Missing"],
  [
    {
      artifact: { workflow_run: { id: 124, head_sha: "a".repeat(40), head_branch: "release/1.0" } },
    },
    "different CI source",
  ],
  [{ artifact: { digest: `sha256:${"0".repeat(64)}` } }, "Actions digest"],
  [{ run: { conclusion: "failure" } }, "exact-source"],
  [{ manifest: { dirty: true } }, "clean source/version/CI identity"],
  [{ manifest: { ci: undefined } }, "clean source/version/CI identity"],
  [{ manifest: { sourceSha: "b".repeat(40) } }, "clean source/version/CI identity"],
  [
    {
      sealed: {
        ci: {
          repository: "thedannywahl/cssdoc",
          workflow: ".github/workflows/ci.yml",
          branch: "release/1.0",
          event: "push",
          runId: 999,
          runAttempt: 2,
        },
      },
    },
    "authorized CI identity",
  ],
  [{ manifest: { directory: "../outside" } }, "Unsafe npm candidate directory"],
  [{ extraFile: true }, "artifact ZIP members"],
  [{ corruptPackage: true }, "checksum mismatch"],
])("rejects incorrect evidence or bytes: %j", async (change, message) => {
  const { root, context, sourceSha } = await fixture(change);

  expect(() => downloadVerifiedReleaseAssets(root, context, sourceSha)).toThrow(message);
});
