import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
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

test("release hook syncs Zed and generates notes for the package version", async () => {
  const { syncZedVersion } = await import("./sync-zed-version.mts");
  const { syncDocsVersion } = await import("./sync-docs-version.mts");
  const { syncVsCodeVersion } = await import("./sync-vscode-version.mts");
  const { writeReleaseChannel } = await import("./release-channel.mts");
  const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  await import("./release-changelog.mts");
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
  expect(execFileSync).toHaveBeenCalledWith("changelogen", ["--output", "-r", version], {
    stdio: "inherit",
  });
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
