import { execFileSync } from "node:child_process";
import type * as ChildProcess from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { consumeReleaseAssets } from "./consume-release-assets.mts";
import { installGhResponses, sealedCheckout } from "./fixtures/sealed-checkout.mts";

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

async function fixture(branch = "release/1.0", version = "1.0.0") {
  const native = await vi.importActual<typeof ChildProcess>("node:child_process");
  const executeFixture = (command: string, args: string[], options?: { cwd?: string }) =>
    native.execFileSync(command, args, { ...options, encoding: "utf8" });
  const data = sealedCheckout(executeFixture, directories, version, branch);
  data.manifest.ci.branch = branch;
  data.manifest.npm.ci.branch = branch;
  writeFileSync(join(data.output, "release-manifest.json"), JSON.stringify(data.manifest));
  const path = join(data.root, ".release-artifacts/sealed.zip");
  native.execFileSync("zip", ["-qr", path, "."], { cwd: data.output });
  const zip = readFileSync(path);
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    const argv = args ?? [];
    if (command !== "gh") return native.execFileSync(command, argv, options);
    if (argv[1]?.endsWith("/zip")) return zip;
    if (argv[1]?.includes("/artifacts?")) {
      return JSON.stringify([
        {
          artifacts: [
            {
              id: 456,
              name: "release-assets-2",
              expired: false,
              digest: `sha256:${createHash("sha256").update(zip).digest("hex")}`,
              workflow_run: { id: 123, head_sha: data.sourceSha, head_branch: branch },
            },
          ],
        },
      ]);
    }
    if (argv[1]?.includes("/jobs?")) {
      return JSON.stringify([
        { jobs: [{ name: "ci-gate", status: "completed", conclusion: "success" }] },
      ]);
    }
    return JSON.stringify({
      id: 123,
      run_attempt: 2,
      path: data.context.workflow,
      head_sha: data.sourceSha,
      head_branch: branch,
      event: "push",
      status: "completed",
      conclusion: "success",
      repository: { full_name: data.context.repository },
      head_repository: { full_name: data.context.repository },
    });
  });
  const request = {
    CSSDOC_CI_RUN_ID: "123",
    CSSDOC_CI_RUN_ATTEMPT: "2",
    CSSDOC_RELEASE_SHA: data.sourceSha,
    CSSDOC_CI_EVENT: "push",
    CSSDOC_CI_BRANCH: branch,
  };
  return { ...data, request, native, zipPath: path };
}

test.each([
  ["release/1.0", "1.0.0"],
  ["release/1.1", "1.1.0"],
])("retains identical verified bytes for %s without rebuilding", async (branch, version) => {
  const { root, request, manifest, output } = await fixture(branch, version);
  const directory = consumeReleaseAssets(root, request, "release");
  for (const filename of [
    ...manifest.artifacts.map((asset) => asset.filename),
    "release-manifest.json",
  ]) {
    expect(readFileSync(join(directory, filename))).toEqual(readFileSync(join(output, filename)));
  }

  expect(vi.mocked(execFileSync).mock.calls.some(([command]) => command === "vp")).toBe(false);
  expect(() => consumeReleaseAssets(root, request, "release")).toThrow("EEXIST");
});

test("rejects a source-bound sealed set whose version belongs to another release line", async () => {
  const { root, request } = await fixture("release/1.1", "1.0.0");

  expect(() => consumeReleaseAssets(root, request, "release")).toThrow("doesn't belong");
});

test("rejects a linked consumer directory rather than writing outside the checkout", async () => {
  const { root, request } = await fixture();
  const parent = join(root, ".release-artifacts");
  const target = join(root, ".git/producer-artifacts");
  renameSync(parent, target);
  symlinkSync(target, parent, "junction");

  expect(() => consumeReleaseAssets(root, request, "release")).toThrow(
    "Unsafe consumer artifact directory",
  );
});

test("main candidates authorize docs only, never npm or marketplace consumption", async () => {
  const { root, request } = await fixture("main");

  expect(() => consumeReleaseAssets(root, request, "release")).toThrow("release/<major>.<minor>");
  expect(consumeReleaseAssets(root, request, "docs")).toBe(
    join(root, ".release-artifacts/verified"),
  );
});

test("CLI failures surface missing server identity instead of inferring a source run", async () => {
  const { root, native } = await fixture();

  expect(() =>
    native.execFileSync(
      process.execPath,
      [fileURLToPath(new URL("./consume-release-assets.mts", import.meta.url))],
      {
        cwd: root,
        env: { ...process.env, CSSDOC_CI_RUN_ID: "", CSSDOC_CI_RUN_ATTEMPT: "" },
        stdio: "pipe",
      },
    ),
  ).toThrow("CSSDOC_CI_RUN_ID");
});

test.each(["release", "docs"])(
  "actual CLI authorizes and retains exact offline CI assets: %s",
  async (purpose) => {
    const { root, request, native, zipPath, context, manifest, output } = await fixture();
    const endpoint = `repos/${context.repository}/actions/runs/${context.runId}`;
    const mock = vi.mocked(execFileSync).getMockImplementation();
    if (!mock) throw new Error("Missing GitHub API fixture implementation.");
    const responses: Record<string, { json?: string; file?: string }> = Object.fromEntries(
      [
        endpoint,
        `${endpoint}/attempts/2/jobs?per_page=100`,
        `${endpoint}/artifacts?per_page=100`,
      ].map((path) => [path, { json: String(mock("gh", ["api", path])) }]),
    );
    responses[`repos/${context.repository}/actions/artifacts/456/zip`] = { file: zipPath };
    responses[`repos/${context.repository}/git/ref/heads/${context.branch}`] = {
      json: JSON.stringify({
        ref: `refs/heads/${context.branch}`,
        object: { type: "commit", sha: request.CSSDOC_RELEASE_SHA },
      }),
    };
    const bin = installGhResponses(root, responses);
    const environment = { ...process.env, ...request, PATH: `${bin}:${process.env.PATH ?? ""}` };
    native.execFileSync(
      process.execPath,
      [fileURLToPath(new URL("./ci-provenance.mts", import.meta.url))],
      { cwd: root, env: environment },
    );
    native.execFileSync(
      process.execPath,
      [
        fileURLToPath(new URL("./consume-release-assets.mts", import.meta.url)),
        ...(purpose === "docs" ? ["--docs"] : []),
      ],
      { cwd: root, env: environment },
    );
    for (const { filename } of manifest.artifacts) {
      expect(readFileSync(join(root, ".release-artifacts/verified", filename))).toEqual(
        readFileSync(join(output, filename)),
      );
    }
  },
);
