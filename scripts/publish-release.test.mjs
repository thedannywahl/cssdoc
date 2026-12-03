import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { publishRelease } from "./publish-release.mts";

vi.mock(import("node:child_process"), () => ({ execFileSync: vi.fn() }));
const directories = [];
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture(version, npmTag) {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-publish-"));
  directories.push(root);
  mkdirSync(join(root, "docs/.vitepress/versions"), { recursive: true });
  writeFileSync(join(root, "package.json"), JSON.stringify({ version }));
  writeFileSync(join(root, "release-channel.json"), JSON.stringify({ version, npmTag }));
  const prerelease = version.includes("-");
  writeFileSync(
    join(root, "docs/.vitepress/versions/versions.jsonc"),
    "// Release-managed file. Do not edit manually.\n" +
      JSON.stringify({
        latest: "current",
        ...(prerelease ? { next: "next" } : {}),
        versions: {
          [prerelease ? "next" : "current"]: {
            release: version,
            npmTag,
            path: "current",
            runtime: "workspace",
            label: "test",
          },
        },
      }),
  );
  vi.stubEnv("GITHUB_REF_NAME", `v${version}`);
  return root;
}

test.each([
  ["1.0.0-beta.1", "beta"],
  ["1.0.0-beta.2", "canary"],
  ["1.0.0", "latest"],
])("publishes %s only to the committed %s channel", (version, tag) => {
  const root = fixture(version, tag);
  publishRelease(root, "--dry-run");
  expect(execFileSync).toHaveBeenCalledWith(
    "vp",
    [
      "pm",
      "publish",
      "-r",
      "--provenance",
      "--access",
      "public",
      "--no-git-checks",
      "--tag",
      tag,
      "--dry-run",
    ],
    { cwd: root, stdio: "inherit" },
  );
});

test.each([
  ["1.0.0-beta.1", "beta", "true"],
  ["1.0.0", "latest", "false"],
])("reports GitHub release metadata for %s without publishing", (version, tag, prerelease) => {
  const root = fixture(version, tag);
  const output = vi.spyOn(console, "log").mockReturnValue(undefined);
  publishRelease(root, "--metadata");
  expect(output).toHaveBeenCalledWith(`npm-tag=${tag}\nprerelease=${prerelease}`);
  expect(execFileSync).not.toHaveBeenCalled();
});

test("rejects unprepared channels, tag mismatches, and unsafe npm channels before publication", () => {
  const root = fixture("1.0.0-beta.1", "latest");
  expect(() => publishRelease(root)).toThrow("Invalid npm tag");
  const valid = fixture("1.0.0-beta.1", "beta");
  vi.stubEnv("GITHUB_REF_NAME", "v1.0.0");
  expect(() => publishRelease(valid)).toThrow("does not match");
  writeFileSync(join(valid, "package.json"), '{"version":"1.0.0-beta.2"}');
  expect(() => publishRelease(valid)).toThrow("No prepared publication channel");
  expect(execFileSync).not.toHaveBeenCalled();
});

function mockRegistry(version, initialNext) {
  const tags = new Map([
    ["@cssdoc/core", { latest: "0.20.1", ...(initialNext && { next: initialNext }) }],
    ["@cssdoc/index", { latest: "0.20.1", ...(initialNext && { next: initialNext }) }],
  ]);
  vi.mocked(execFileSync).mockImplementation((_command, args) => {
    if (args[1] === "list") {
      return JSON.stringify([
        { name: "private", version, private: true },
        ...[...tags.keys()].map((name) => ({ name, version, private: false })),
      ]);
    }
    if (args[1] === "view") return JSON.stringify(tags.get(args[2]));
    if (args[1] === "dist-tag" && args[2] === "add") {
      const separator = args[3].lastIndexOf("@");
      tags.get(args[3].slice(0, separator)).next = args[3].slice(separator + 1);
    }
    if (args[1] === "dist-tag" && args[2] === "rm") delete tags.get(args[3]).next;
    return "";
  });
  return tags;
}

test("publishes prereleases under their channel and moves next for each public package", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  const tags = mockRegistry("1.0.0-beta.2", "1.0.0-beta.1");
  publishRelease(root);
  expect([...tags.values()].map(({ next }) => next)).toEqual(["1.0.0-beta.2", "1.0.0-beta.2"]);
  expect(execFileSync).toHaveBeenCalledWith(
    "vp",
    expect.arrayContaining(["publish", "--tag", "beta"]),
    { cwd: root, stdio: "inherit" },
  );
  vi.mocked(execFileSync).mockClear();
  publishRelease(root, "--sync-tags");
  expect(execFileSync.mock.calls.some(([, args]) => args.includes("dist-tag"))).toBe(false);
  expect(execFileSync.mock.calls.some(([, args]) => args.includes("publish"))).toBe(false);
});

test("removes next on stable promotion and refuses to replace a newer preview", () => {
  const root = fixture("1.0.0", "latest");
  const tags = mockRegistry("1.0.0", "1.0.0-rc.1");
  publishRelease(root);
  expect([...tags.values()].map(({ next }) => next)).toEqual([undefined, undefined]);
  mockRegistry("1.0.0", "1.1.0-beta.1");
  vi.mocked(execFileSync).mockClear();
  expect(() => publishRelease(root)).toThrow("newer next");
  expect(execFileSync.mock.calls.some(([, args]) => args.includes("publish"))).toBe(false);
});

test("publishes a stable patch without replacing a newer prepared preview tag", () => {
  const root = fixture("0.20.2", "latest");
  writeFileSync(
    join(root, "docs/.vitepress/versions/versions.jsonc"),
    JSON.stringify({
      latest: "current",
      next: "next",
      versions: {
        current: {
          release: "0.20.2",
          npmTag: "latest",
          path: "current",
          runtime: "workspace",
          label: "current",
        },
        next: {
          release: "1.0.0-beta.1",
          npmTag: "beta",
          path: "next",
          runtime: "workspace",
          label: "next",
        },
      },
    }),
  );
  const tags = mockRegistry("0.20.2", "1.0.0-beta.1");
  publishRelease(root);
  expect([...tags.values()].map(({ next }) => next)).toEqual(["1.0.0-beta.1", "1.0.0-beta.1"]);
  expect(execFileSync.mock.calls.some(([, args]) => args.includes("dist-tag"))).toBe(false);
  mockRegistry("0.20.2", "1.0.0-beta.2");
  vi.mocked(execFileSync).mockClear();
  expect(() => publishRelease(root)).toThrow("newer next");
  expect(execFileSync.mock.calls.some(([, args]) => args.includes("publish"))).toBe(false);
});

test("fails if a post-publication next tag doesn't match", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  mockRegistry("1.0.0-beta.2", "1.0.0-beta.1");
  const registry = vi.mocked(execFileSync).getMockImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    if (args[1] === "dist-tag") return "";
    return registry(command, args, options);
  });
  expect(() => publishRelease(root)).toThrow("expected 1.0.0-beta.2");
});

test("retries a partially synchronized release without republishing", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  const tags = mockRegistry("1.0.0-beta.2", "1.0.0-beta.1");
  const registry = vi.mocked(execFileSync).getMockImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    if (args[1] === "dist-tag" && args[3].startsWith("@cssdoc/index@")) {
      throw new Error("tag write failed");
    }
    return registry(command, args, options);
  });
  expect(() => publishRelease(root)).toThrow("tag write failed");
  expect(tags.get("@cssdoc/core").next).toBe("1.0.0-beta.2");
  vi.mocked(execFileSync).mockImplementation(registry);
  vi.mocked(execFileSync).mockClear();
  publishRelease(root, "--sync-tags");
  expect(tags.get("@cssdoc/index").next).toBe("1.0.0-beta.2");
  expect(execFileSync.mock.calls.some(([, args]) => args.includes("publish"))).toBe(false);
});

test("accepts a registry 404 only before publication, not during retry or verification", () => {
  const root = fixture("1.0.0", "latest");
  mockRegistry("1.0.0");
  const registry = vi.mocked(execFileSync).getMockImplementation();
  let published = false;
  const missing = Object.assign(new Error("not found"), {
    stdout: JSON.stringify({ error: { code: "ERR_PNPM_FETCH_404" } }),
  });
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    if (args[1] === "publish") published = true;
    if (args[1] === "view" && args[2] === "@cssdoc/core") throw missing;
    return registry(command, args, options);
  });
  expect(() => publishRelease(root)).toThrow("not found");
  expect(published).toBe(true);
  published = false;
  expect(() => publishRelease(root, "--sync-tags")).toThrow("not found");
  expect(published).toBe(false);
});

test("rejects other registry failures before publication", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  mockRegistry("1.0.0-beta.2");
  const registry = vi.mocked(execFileSync).getMockImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    if (args[1] === "view") {
      throw Object.assign(new Error("registry unavailable"), {
        stdout: JSON.stringify({ error: { code: "ECONNREFUSED" } }),
      });
    }
    return registry(command, args, options);
  });
  expect(() => publishRelease(root)).toThrow("registry unavailable");
  expect(execFileSync.mock.calls.some(([, args]) => args.includes("publish"))).toBe(false);
});
