import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { beforeEach, expect, test, vi } from "vite-plus/test";

import {
  previewReleaseChannel,
  readReleaseChannel,
  writeReleaseChannel,
} from "./release-channel.mts";

vi.mock(import("node:child_process"), () => ({
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));

/** Answers git as a complete clone whose tags all exist on origin. */
function mockTags(
  tags: string[],
  { shallow = false, remote = tags }: { shallow?: boolean; remote?: string[] } = {},
): void {
  vi.mocked(execFileSync).mockImplementation((_command, args = []) => {
    if (args[0] === "rev-parse") return shallow ? "true\n" : "false\n";
    if (args[0] === "ls-remote") return remote.map((tag) => `0\trefs/tags/${tag}\n`).join("");
    return tags.map((tag) => `${tag}\n`).join("");
  });
}

beforeEach(() => mockTags(["v0.20.1"]));

test("records and validates an explicit publication channel independently of docs", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-channel-"));
  try {
    expect(() => readReleaseChannel(root, "1.0.0-beta.1")).toThrow("Missing publication channel");
    expect(previewReleaseChannel(root, "1.0.0-beta.1")).toBe("beta");

    writeReleaseChannel(root, "1.0.0-beta.1", "canary");

    expect(readReleaseChannel(root, "1.0.0-beta.1")).toEqual({
      version: "1.0.0-beta.1",
      npmTag: "canary",
      nextVersion: "1.0.0-beta.1",
    });
    expect(previewReleaseChannel(root, "1.0.0-beta.1")).toBe("canary");
    expect(previewReleaseChannel(root, "1.0.0-beta.2")).toBe("beta");
    expect(() => writeReleaseChannel(root, "1.0.0-beta.1", "other")).toThrow("already canary");
    expect(() => readReleaseChannel(root, "1.0.0-beta.2")).toThrow(
      "No prepared publication channel",
    );

    writeFileSync(
      join(root, "release-channel.json"),
      '{"version":"1.0.0-beta.1","npmTag":"latest"}',
    );

    expect(() => readReleaseChannel(root, "1.0.0-beta.1")).toThrow("Invalid npm tag");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("records an unreleased newer preview for stable patches but ignores promoted previews", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-channel-tags-"));
  try {
    mockTags(["v0.20.1", "v1.0.0-beta.1"]);
    writeReleaseChannel(root, "0.20.2");

    expect(readReleaseChannel(root, "0.20.2").nextVersion).toBe("1.0.0-beta.1");

    mockTags(["v0.20.1", "v1.0.0-beta.1", "v1.0.0"]);
    writeReleaseChannel(root, "1.0.1");

    expect(readReleaseChannel(root, "1.0.1").nextVersion).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects mismatched next metadata before publication", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-channel-invalid-"));
  try {
    writeFileSync(
      join(root, "release-channel.json"),
      JSON.stringify({ version: "1.0.0-beta.1", npmTag: "beta", nextVersion: "1.1.0-beta.1" }),
    );

    expect(() => readReleaseChannel(root, "1.0.0-beta.1")).toThrow("Invalid next release");
    expect(() => writeReleaseChannel(root, "1.0.0-beta.1")).toThrow("Invalid next release");

    writeFileSync(
      join(root, "release-channel.json"),
      JSON.stringify({ version: "1.0.0", npmTag: "latest", nextVersion: "" }),
    );

    expect(() => readReleaseChannel(root, "1.0.0")).toThrow("Invalid next release");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("refuses to prepare an older preview and accepts a tagged retry", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-channel-preview-"));
  try {
    mockTags(["v0.20.1", "v1.0.0-beta.2"]);

    expect(() => writeReleaseChannel(root, "1.0.0-beta.1")).toThrow("isn't the newest preview");

    mockTags(["v0.20.1", "v1.0.0-beta.2"]);
    writeReleaseChannel(root, "1.0.0-beta.2");

    expect(readReleaseChannel(root, "1.0.0-beta.2").nextVersion).toBe("1.0.0-beta.2");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("refuses to record a channel from a shallow clone or stale local tags", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-release-channel-stale-"));
  try {
    mockTags(["v0.20.1"], { shallow: true });

    expect(() => writeReleaseChannel(root, "0.20.2")).toThrow("shallow clone");

    // Without the newer preview tag, a stable patch would drop npm's `next` tag on publication.
    mockTags(["v0.20.1"], { remote: ["v0.20.1", "v1.0.0-beta.1"] });

    expect(() => writeReleaseChannel(root, "0.20.2")).toThrow("missing v1.0.0-beta.1 from origin");
    expect(existsSync(join(root, "release-channel.json"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
