import { execFileSync, spawnSync } from "node:child_process";
import type * as ChildProcess from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { syncDocsVersion } from "../docs/sync-docs-version.mts";
import { syncVsCodeVersion } from "../editor/sync-vscode-version.mts";
import type { syncZedVersion } from "../editor/sync-zed-version.mts";
import type { syncReadmeLinks } from "../generation/sync-readme-links.mts";
import type { syncRuleDocsUrl } from "../generation/sync-rule-docs-url.mts";
import { syncSchemaId } from "../generation/sync-schema.mts";
import { prepareRelease } from "./prepare-release.mts";
import type { writeReleaseChannel } from "./release-channel.mts";
import { renderReleaseNotes } from "./release-notes.mts";
import type { writeRootReleaseNotes } from "./release-notes.mts";
import { versionWithChangesets } from "./version-changesets.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));
vi.mock(import("./version-changesets.mts"), async (original) => ({
  ...(await original()),
  versionWithChangesets: vi.fn<typeof versionWithChangesets>(),
}));
vi.mock(import("../docs/sync-docs-version.mts"), () => ({
  syncDocsVersion: vi.fn<typeof syncDocsVersion>(),
}));
vi.mock(import("../generation/sync-schema.mts"), () => ({
  syncSchemaId: vi.fn<typeof syncSchemaId>(),
}));
vi.mock(import("../editor/sync-vscode-version.mts"), () => ({
  syncVsCodeVersion: vi.fn<typeof syncVsCodeVersion>(),
}));
vi.mock(import("../editor/sync-zed-version.mts"), () => ({
  syncZedVersion: vi.fn<typeof syncZedVersion>(),
}));
vi.mock(import("./release-channel.mts"), () => ({
  writeReleaseChannel: vi.fn<typeof writeReleaseChannel>(),
}));
vi.mock(import("../generation/sync-readme-links.mts"), () => ({
  syncReadmeLinks: vi.fn<typeof syncReadmeLinks>(),
}));
vi.mock(import("../generation/sync-rule-docs-url.mts"), () => ({
  syncRuleDocsUrl: vi.fn<typeof syncRuleDocsUrl>(),
}));
vi.mock(import("./release-notes.mts"), () => ({
  renderReleaseNotes: vi.fn<typeof renderReleaseNotes>(() =>
    Promise.resolve("### Fixes\n\n- Fix grammar."),
  ),
  writeRootReleaseNotes: vi.fn<typeof writeRootReleaseNotes>(),
}));
const directories: string[] = [];
const baseSha = "a".repeat(40);
type ReleasePlan = Parameters<NonNullable<Parameters<typeof versionWithChangesets>[2]>>[0];
const emptyPlan = { releases: [], changesets: [], preState: undefined } satisfies ReleasePlan;

afterEach(() => {
  vi.clearAllMocks();
  vi.mocked(execFileSync).mockReset();
  vi.mocked(versionWithChangesets).mockReset();
  vi.mocked(syncDocsVersion).mockReset();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function readPreparationState(root: string): Record<string, unknown> {
  const value: unknown = JSON.parse(
    readFileSync(join(root, ".release-artifacts/preparation.json"), "utf8"),
  );
  if (!isRecord(value)) {
    throw new TypeError("Invalid preparation state fixture.");
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fixture(branch = "release/1.0", version = "1.0.0-rc.1") {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-prepare-release-"));
  directories.push(root);
  vi.mocked(execFileSync).mockImplementation((_command, args = []) => {
    if (args[0] === "branch") return branch;
    if (args[0] === "rev-parse") return baseSha;
    return "";
  });
  vi.mocked(versionWithChangesets).mockImplementation(async (_root, _mode, beforeApply) => {
    if (!beforeApply) throw new Error("Missing preparation callback.");
    await beforeApply(emptyPlan, version);
    return version;
  });
  return root;
}

test("synchronizes versioned schemas before snapshots without redundant build, test, tag, or publish", async () => {
  const root = fixture();

  await expect(prepareRelease(root, "rc")).resolves.toBe("1.0.0-rc.1");
  expect(syncSchemaId).toHaveBeenCalledWith(root, "1.0.0-rc.1");
  expect(syncDocsVersion).toHaveBeenCalledWith(root, "1.0.0-rc.1");
  expect(syncVsCodeVersion).toHaveBeenCalledWith(root);
  expect(vi.mocked(syncSchemaId).mock.invocationCallOrder[0]).toBeLessThan(
    vi.mocked(syncDocsVersion).mock.invocationCallOrder[0],
  );
  expect(execFileSync).toHaveBeenCalledWith(
    process.execPath,
    [join(root, "scripts/generation/sync-model-schema.mts")],
    { cwd: root, stdio: "inherit" },
  );
  expect(execFileSync).toHaveBeenCalledWith(
    "vp",
    ["install", "--lockfile-only", "--ignore-scripts"],
    {
      cwd: root,
      stdio: "inherit",
    },
  );
  expect(
    vi
      .mocked(execFileSync)
      .mock.calls.some(
        ([, args]) =>
          args?.includes("build") ||
          args?.includes("test") ||
          args?.includes("publish") ||
          args?.includes("push") ||
          args?.includes("tag"),
      ),
  ).toBe(false);
  expect(renderReleaseNotes).toHaveBeenCalledOnce();

  const state = readPreparationState(root);

  expect(state).toMatchObject({ status: "complete", baseSha, mode: "rc", version: "1.0.0-rc.1" });
  await expect(prepareRelease(root, "rc")).resolves.toBe("1.0.0-rc.1");
  expect(versionWithChangesets).toHaveBeenCalledOnce();
});

test("prepares a beta version on its matching release line", async () => {
  const root = fixture("release/1.1", "1.1.0-beta.1");

  await expect(prepareRelease(root, "beta")).resolves.toBe("1.1.0-beta.1");

  expect(syncDocsVersion).toHaveBeenCalledWith(root, "1.1.0-beta.1");
  expect(readPreparationState(root)).toMatchObject({
    status: "complete",
    baseSha,
    mode: "beta",
    version: "1.1.0-beta.1",
  });
});

test("retains failed output and refuses a destructive or double-version retry", async () => {
  const root = fixture();
  vi.mocked(syncDocsVersion).mockImplementation(() => {
    throw new Error("snapshot failed");
  });

  await expect(prepareRelease(root, "rc")).rejects.toThrow("partial output was retained");
  expect(readPreparationState(root).status).toBe("failed");
  await expect(prepareRelease(root, "rc")).rejects.toThrow("fresh clean checkout");
  expect(versionWithChangesets).toHaveBeenCalledOnce();
});

test("rejects unrelated branches and dirty checkouts before versioning", async () => {
  const root = fixture();
  const clean = vi.mocked(execFileSync).getMockImplementation();
  if (!clean) throw new Error("Missing clean checkout fixture.");
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) =>
    args[0] === "branch" ? "main" : clean(command, args, options),
  );

  await expect(prepareRelease(root, "rc")).rejects.toThrow("release/<major>.<minor>");

  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) =>
    args[0] === "status" ? " M package.json" : clean(command, args, options),
  );

  await expect(prepareRelease(root, "rc")).rejects.toThrow("clean checkout");
  expect(versionWithChangesets).not.toHaveBeenCalled();
});

test("refuses to reuse a completed preparation after output changes", async () => {
  const root = fixture();
  await prepareRelease(root, "rc");
  const clean = vi.mocked(execFileSync).getMockImplementation();
  if (!clean) throw new Error("Missing clean checkout fixture.");
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) =>
    args[0] === "diff" ? "changed output" : clean(command, args, options),
  );

  await expect(prepareRelease(root, "rc")).rejects.toThrow("Prepared output changed");
  expect(versionWithChangesets).toHaveBeenCalledOnce();
});

test("fingerprints and resumes a preparation with a large tracked documentation diff", async () => {
  const root = fixture();
  const { execFileSync: realExecFileSync } =
    await vi.importActual<typeof ChildProcess>("node:child_process");
  const runGit = (...args: string[]) =>
    realExecFileSync("git", args, { cwd: root, encoding: "utf8" });
  runGit("init", "-q", "-b", "release/1.0");
  writeFileSync(join(root, ".gitignore"), ".release-artifacts/\n");
  const docs = join(root, "docs.md");
  writeFileSync(docs, "old documentation line\n".repeat(60_000));
  runGit("add", ".gitignore", "docs.md");
  runGit("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", "fixture");

  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) =>
    command === "git" ? realExecFileSync(command, args, options) : "",
  );
  vi.mocked(syncDocsVersion).mockImplementation(() => {
    writeFileSync(docs, "new documentation line\n".repeat(60_000));
    return Promise.resolve();
  });

  await expect(prepareRelease(root, "rc")).resolves.toBe("1.0.0-rc.1");
  await expect(prepareRelease(root, "rc")).resolves.toBe("1.0.0-rc.1");

  writeFileSync(docs, "modified after preparation\n");

  await expect(prepareRelease(root, "rc")).rejects.toThrow("Prepared output changed");
});

test("fingerprints newly generated snapshots and rejects changed or symlinked output", async () => {
  const root = fixture();
  const snapshot = join(root, "schema.json");
  vi.mocked(syncDocsVersion).mockImplementation(() => {
    writeFileSync(snapshot, '{"version":1}');
    return Promise.resolve();
  });
  const clean = vi.mocked(execFileSync).getMockImplementation();
  if (!clean) throw new Error("Missing clean checkout fixture.");
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) =>
    args[0] === "ls-files" ? "schema.json\0" : clean(command, args, options),
  );
  await prepareRelease(root, "rc");

  await expect(prepareRelease(root, "rc")).resolves.toBe("1.0.0-rc.1");

  writeFileSync(snapshot, '{"version":2}');

  await expect(prepareRelease(root, "rc")).rejects.toThrow("Prepared output changed");

  symlinkSync(snapshot, join(root, "linked.json"));
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) =>
    args[0] === "ls-files" ? "linked.json\0" : clean(command, args, options),
  );

  await expect(prepareRelease(root, "rc")).rejects.toThrow("isn't a regular file");
});

test("refuses dangling state symlinks before changing versions or writing their targets", async () => {
  const root = fixture();
  mkdirSync(join(root, ".release-artifacts"));
  symlinkSync(join(root, "outside.json"), join(root, ".release-artifacts/preparation.json"));

  await expect(prepareRelease(root, "rc")).rejects.toThrow("Unsafe preparation state file");
  expect(versionWithChangesets).not.toHaveBeenCalled();
});

test("rejects a symlinked output directory without writing recovery state outside it", async () => {
  const root = fixture();
  const target = join(root, "outside");
  mkdirSync(target);
  symlinkSync(target, join(root, ".release-artifacts"), "dir");

  await expect(prepareRelease(root, "rc")).rejects.toThrow("Unsafe preparation output directory");
  expect(versionWithChangesets).not.toHaveBeenCalled();
  expect(existsSync(join(target, "preparation.json"))).toBe(false);
});

test("rejects a proposed release outside its branch before synchronizing snapshots", async () => {
  const root = fixture();
  vi.mocked(versionWithChangesets).mockImplementation(async (_root, _mode, beforeApply) => {
    if (!beforeApply) throw new Error("Missing preparation callback.");
    await beforeApply(emptyPlan, "2.0.0-rc.1");
    return "2.0.0-rc.1";
  });

  await expect(prepareRelease(root, "rc")).rejects.toThrow("partial output was retained");
  expect(syncDocsVersion).not.toHaveBeenCalled();
  expect(renderReleaseNotes).not.toHaveBeenCalled();
});

test("CLI rejects feature-branch preparation before changing its checkout", () => {
  const root = fixture();
  const initialized = spawnSync("git", ["init", "-q", "-b", "feature", root], {
    encoding: "utf8",
  });

  expect(initialized.status).toBe(0);

  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./prepare-release.mts", import.meta.url)), "rc"],
    { cwd: root, encoding: "utf8" },
  );

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("release/<major>.<minor>");
});

test("prepares another minor line while retaining cross-line version rejection", async () => {
  const root = fixture("release/1.1", "1.1.0-rc.1");

  await expect(prepareRelease(root, "rc")).resolves.toBe("1.1.0-rc.1");
  expect(syncDocsVersion).toHaveBeenCalledWith(root, "1.1.0-rc.1");
});
