import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:child_process"), async (importOriginal) => ({
  ...(await importOriginal()),
  execFileSync: vi.fn(),
}));
vi.mock(import("node:fs"), async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, readFileSync: vi.fn(original.readFileSync) };
});
vi.mock(import("./sync-zed-version.mts"), () => ({ syncZedVersion: vi.fn() }));
vi.mock(import("./sync-docs-version.mts"), () => ({ syncDocsVersion: vi.fn() }));
vi.mock(import("./sync-vscode-version.mts"), () => ({ syncVsCodeVersion: vi.fn() }));
vi.mock(import("./release-channel.mts"), () => ({ writeReleaseChannel: vi.fn() }));
vi.mock(import("./sync-schema.mts"), () => ({ syncSchemaId: vi.fn() }));
vi.mock(import("./sync-readme-links.mts"), () => ({ syncReadmeLinks: vi.fn() }));

test("release hook syncs Zed and generates notes for the package version", async () => {
  const { syncZedVersion } = await import("./sync-zed-version.mts");
  const { syncDocsVersion } = await import("./sync-docs-version.mts");
  const { syncVsCodeVersion } = await import("./sync-vscode-version.mts");
  const { writeReleaseChannel } = await import("./release-channel.mts");
  const { syncSchemaId } = await import("./sync-schema.mts");
  const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  await import("./release-changelog.mts");

  expect(syncSchemaId).toHaveBeenCalledWith(fileURLToPath(new URL("..", import.meta.url)), version);

  const root = fileURLToPath(new URL("..", import.meta.url));

  expect(execFileSync).toHaveBeenCalledWith(
    process.execPath,
    [join(root, "scripts/sync-model-schema.mts")],
    { cwd: root, stdio: "inherit" },
  );
  // The docs snapshot captures the packaged schema, so its ID must be pinned first.
  expect(vi.mocked(syncSchemaId).mock.invocationCallOrder[0]).toBeLessThan(
    vi.mocked(syncDocsVersion).mock.invocationCallOrder[0],
  );
  expect(vi.mocked(execFileSync).mock.invocationCallOrder[0]).toBeLessThan(
    vi.mocked(syncDocsVersion).mock.invocationCallOrder[0],
  );
  expect(syncZedVersion).toHaveBeenCalledWith(fileURLToPath(new URL("..", import.meta.url)), true);
  expect(syncDocsVersion).toHaveBeenCalledWith(
    fileURLToPath(new URL("..", import.meta.url)),
    version,
    process.argv[2],
  );
  expect(syncVsCodeVersion).toHaveBeenCalledWith(fileURLToPath(new URL("..", import.meta.url)));
  expect(writeReleaseChannel).toHaveBeenCalledWith(
    fileURLToPath(new URL("..", import.meta.url)),
    version,
    process.argv[2],
  );
  expect(execFileSync).toHaveBeenCalledWith("vp", ["run", "build"], {
    cwd: root,
    stdio: "inherit",
  });
  expect(execFileSync).toHaveBeenCalledWith("vp", ["run", "test"], {
    cwd: root,
    stdio: "inherit",
  });
  expect(execFileSync).toHaveBeenCalledWith("changelogen", ["--output", "-r", version], {
    stdio: "inherit",
  });
});

test("release hook stops before changelog generation when post-bump tests fail", async () => {
  vi.resetModules();
  vi.mocked(execFileSync).mockClear();
  vi.mocked(execFileSync).mockImplementation((command, args) => {
    if (command === "vp" && Array.isArray(args) && args[1] === "test") {
      throw new Error("post-bump tests failed");
    }
    return "";
  });
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  try {
    await expect(import("./release-changelog.mts")).rejects.toThrow("post-bump tests failed");
    expect(execFileSync).not.toHaveBeenCalledWith(
      "changelogen",
      expect.anything(),
      expect.anything(),
    );
  } finally {
    error.mockRestore();
    vi.mocked(execFileSync).mockReset();
  }
});

test("release hook fails explicitly when the package version is missing", async () => {
  vi.resetModules();
  vi.mocked(execFileSync).mockClear();
  vi.mocked(readFileSync).mockReturnValueOnce("{}");
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  const previousExitCode = process.exitCode;
  try {
    await import("./release-changelog.mts");

    expect(process.exitCode).toBe(1);
    expect(error).toHaveBeenCalledWith(
      "release-changelog: could not read version from package.json",
    );
    expect(execFileSync).not.toHaveBeenCalled();
  } finally {
    error.mockRestore();
    process.exitCode = previousExitCode;
  }
});

test("release hook explains how to retry after a later step fails", async () => {
  vi.resetModules();
  const { syncVsCodeVersion } = await import("./sync-vscode-version.mts");
  vi.mocked(syncVsCodeVersion).mockImplementationOnce(() => {
    throw new Error("vscode failed");
  });
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  try {
    await expect(import("./release-changelog.mts")).rejects.toThrow("vscode failed");

    const message = String(error.mock.calls[0]?.[0]);

    expect(message).toContain("git restore --source=HEAD --staged --worktree -- .");
    expect(message).toMatch(/git clean -fd -- docs\/releases\/\S+ docs\/current docs\/archive/u);
  } finally {
    error.mockRestore();
  }
});
