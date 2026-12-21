import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { downloadVerifiedNpmCandidates } from "./download-npm-candidates.mts";
import { CandidateSet, readNpmCandidates } from "./npm-candidates.mts";
import { publishRelease } from "./publish-release.mts";

vi.mock(import("node:child_process"), () => ({
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));
vi.mock(import("./npm-candidates.mts"), async (importOriginal) => ({
  ...(await importOriginal()),
  readNpmCandidates: vi.fn<typeof readNpmCandidates>(),
}));
vi.mock(import("./download-npm-candidates.mts"), () => ({
  downloadVerifiedNpmCandidates: vi.fn<typeof downloadVerifiedNpmCandidates>(),
}));
const directories: string[] = [];
let currentCandidates: ReturnType<typeof readNpmCandidates> | undefined;
let currentDownloadedCandidates: ReturnType<typeof downloadVerifiedNpmCandidates> | undefined;

type RegistryState = {
  tags: Map<string, Record<string, string>>;
  versions: Map<string, Set<string>>;
  stagedPackage: string | undefined;
  read: (args: readonly string[]) => string;
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  currentCandidates = undefined;
  currentDownloadedCandidates = undefined;
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture(version: string, npmTag?: string): string {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-publish-"));
  directories.push(root);
  vi.mocked(execFileSync).mockImplementation((_command, _args = [], _options = {}) => "");
  writeFileSync(join(root, "package.json"), JSON.stringify({ version }));
  const prerelease = version.includes("-");
  const resolvedTag = npmTag ?? (prerelease ? version.split("-")[1]?.split(".")[0] : "latest");
  writeFileSync(
    join(root, "release-channel.json"),
    JSON.stringify({
      version,
      npmTag: resolvedTag,
      ...(prerelease ? { nextVersion: version } : {}),
    }),
  );
  vi.stubEnv("GITHUB_REF_NAME", `v${version}`);
  vi.stubEnv("GITHUB_REF_TYPE", "tag");
  for (const [name, value] of Object.entries({
    CSSDOC_CI_RUN_ID: "123",
    CSSDOC_CI_RUN_ATTEMPT: "2",
    CSSDOC_RELEASE_SHA: "a".repeat(40),
    CSSDOC_CI_EVENT: "push",
    CSSDOC_CI_BRANCH: `release/${version.split(".").slice(0, 2).join(".")}`,
  })) {
    vi.stubEnv(name, value);
  }
  const artifacts = ["core", "index"].map((name) => {
    const artifactName = `@cssdoc/${name}`;
    const filename = `${name}.tgz`;
    const contents = JSON.stringify({ name: artifactName, version });
    writeFileSync(join(root, filename), contents);
    return {
      name: artifactName,
      version,
      filename,
      size: Buffer.byteLength(contents),
      sha256: createHash("sha256").update(contents).digest("hex"),
    };
  });
  const candidates = {
    manifest: CandidateSet.assert({
      schemaVersion: 1,
      sourceSha: "a".repeat(40),
      dirty: false,
      node: process.version,
      platform: process.platform,
      architecture: process.arch,
      directory: root,
      artifacts,
    }),
    directory: root,
    path: root,
    [Symbol.dispose]: vi.fn<() => void>(),
  };
  currentCandidates = candidates;
  vi.mocked(readNpmCandidates).mockReturnValue(candidates);
  currentDownloadedCandidates = {
    ...candidates,
    remove: vi.fn<() => void>(),
  };
  vi.mocked(downloadVerifiedNpmCandidates).mockReturnValue(currentDownloadedCandidates);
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
      join(root, "core.tgz"),
      "--provenance",
      "--access",
      "public",
      "--no-git-checks",
      "--tag",
      tag,
      "--json",
      "--dry-run",
    ],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
});

test.each([
  ["1.0.0-beta.1", "beta", "true"],
  ["1.0.0", "latest", "false"],
])("reports GitHub release metadata for %s without publishing", (version, tag, prerelease) => {
  const root = fixture(version, tag);
  const output = vi.spyOn(console, "log").mockReturnValue(undefined);
  publishRelease(root, "--metadata");

  expect(output).toHaveBeenCalledWith(`npm-tag=${tag}\nprerelease=${prerelease}\ndeploy-docs=true`);
  expect(execFileSync).not.toHaveBeenCalled();
});

test("branch metadata doesn't treat a v-prefixed branch as a release tag", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  vi.stubEnv("GITHUB_REF_TYPE", "branch");
  vi.stubEnv("GITHUB_REF_NAME", "version/candidate");
  const output = vi.spyOn(console, "log").mockReturnValue(undefined);

  publishRelease(root, "--metadata");

  expect(output).toHaveBeenCalledWith("npm-tag=beta\nprerelease=true\ndeploy-docs=true");
  expect(execFileSync).not.toHaveBeenCalled();
});

test("tag metadata requires the authoritative tag name", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  vi.stubEnv("GITHUB_REF_NAME", undefined);

  expect(() => publishRelease(root, "--metadata")).toThrow("Git tag <missing>");
  expect(execFileSync).not.toHaveBeenCalled();
});

test("stable releases preserve an unrelated preview by deferring the docs deployment", () => {
  const root = fixture("0.20.2", "latest");
  writeFileSync(
    join(root, "release-channel.json"),
    JSON.stringify({ version: "0.20.2", npmTag: "latest", nextVersion: "1.0.0-beta.1" }),
  );
  const output = vi.spyOn(console, "log").mockReturnValue(undefined);
  publishRelease(root, "--metadata");

  expect(output).toHaveBeenCalledWith("npm-tag=latest\nprerelease=false\ndeploy-docs=false");

  const workflow = readFileSync(
    new URL("../../.github/workflows/release.yml", import.meta.url),
    "utf8",
  );

  expect(workflow).toContain("deploy-docs: ${{ steps.release.outputs.deploy-docs }}");
  expect(workflow).toContain("if: ${{ needs.publish.outputs.deploy-docs == 'true' }}");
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

function mockRegistry(
  version: string,
  initialNext?: string,
  stagedPackage?: string,
): Map<string, Record<string, string>> {
  vi.spyOn(Atomics, "wait").mockReturnValue("timed-out");
  const tags = new Map<string, Record<string, string>>([
    ["@cssdoc/core", { latest: "0.20.1", ...(initialNext && { next: initialNext }) }],
    ["@cssdoc/index", { latest: "0.20.1", ...(initialNext && { next: initialNext }) }],
  ]);
  const versions = new Map<string, Set<string>>(
    [...tags].map(([name, values]) => [name, new Set(Object.values(values))]),
  );
  const registry: RegistryState = {
    tags,
    versions,
    stagedPackage,
    read: (args) => readRegistryField(args, tags, versions),
  };
  vi.mocked(execFileSync).mockImplementation((_command, args = []) =>
    runRegistryCommand(args, registry),
  );
  return tags;
}

function packageNameAt(args: readonly string[], index: number): string {
  const name = args[index];
  if (name === undefined) throw new Error("Registry command is missing a package name");
  return name;
}

function readCandidateIntegrity(packageSpec: string): string {
  const name = packageSpec.slice(0, packageSpec.lastIndexOf("@"));
  const candidates = currentCandidates ?? currentDownloadedCandidates;
  if (!candidates) throw new Error("No candidate fixture is available");
  const artifact = candidates.manifest.artifacts.find((entry) => entry.name === name);
  if (!artifact) throw new Error(`No candidate archive for ${name}`);
  return JSON.stringify(
    `sha512-${createHash("sha512")
      .update(readFileSync(join(candidates.directory, artifact.filename)))
      .digest("base64")}`,
  );
}

function readRegistryField(
  args: readonly string[],
  tags: Map<string, Record<string, string>>,
  versions: Map<string, Set<string>>,
): string {
  const packageName = packageNameAt(args, 2);
  switch (args[3]) {
    case "dist-tags": {
      const currentTags = tags.get(packageName);
      if (!currentTags) throw new Error(`Unknown package ${packageName}`);
      return JSON.stringify(currentTags);
    }
    case "versions": {
      const packageVersions = versions.get(packageName);
      if (!packageVersions) throw new Error(`Unknown package ${packageName}`);
      return JSON.stringify([...packageVersions]);
    }
    case "dist.integrity":
      return readCandidateIntegrity(packageName);
    default:
      throw new Error(`Unexpected registry field ${args[3]}`);
  }
}

function publishRegistryPackage(args: readonly string[], registry: RegistryState): void {
  if (args.includes("--dry-run")) return;
  const pkg = parsePackage(readFileSync(packageNameAt(args, 2), "utf8"));
  const packageVersions = registry.versions.get(pkg.name);
  const currentTags = registry.tags.get(pkg.name);
  if (!packageVersions || !currentTags) throw new Error(`Unknown package ${pkg.name}`);
  packageVersions.add(pkg.version);
  currentTags[args[args.indexOf("--tag") + 1]] = pkg.version;
  if (pkg.name === registry.stagedPackage) throw stagedConflict(pkg.name, pkg.version);
}

function updateRegistryTag(args: readonly string[], tags: RegistryState["tags"]): void {
  if (args[2] === "add") {
    const packageVersion = packageNameAt(args, 3);
    const separator = packageVersion.lastIndexOf("@");
    const currentTags = tags.get(packageVersion.slice(0, separator));
    if (!currentTags) throw new Error(`Unknown package in ${packageVersion}`);
    currentTags[packageNameAt(args, 4)] = packageVersion.slice(separator + 1);
  }
  if (args[2] === "rm") {
    const packageName = packageNameAt(args, 3);
    const currentTags = tags.get(packageName);
    if (!currentTags) throw new Error(`Unknown package ${packageName}`);
    delete currentTags[packageNameAt(args, 4)];
  }
}

function runRegistryCommand(args: readonly string[], registry: RegistryState): string {
  if (args[1] === "view") return registry.read(args);
  if (args[1] === "publish") publishRegistryPackage(args, registry);
  if (args[1] === "dist-tag") updateRegistryTag(args, registry.tags);
  return "";
}

function registryImplementation() {
  const implementation = vi.mocked(execFileSync).getMockImplementation();
  if (!implementation) throw new Error("Registry mock has no implementation");
  return implementation;
}

function latestDownloadedCandidates(): ReturnType<typeof downloadVerifiedNpmCandidates> {
  const candidates = currentDownloadedCandidates;
  if (!candidates) throw new Error("No downloaded candidate fixture is available");
  return candidates;
}

function getPackageTags(tags: Map<string, Record<string, string>>, name: string) {
  const result = tags.get(name);
  if (!result) throw new Error(`Unknown package ${name}`);
  return result;
}

function parsePackage(text: string): { name: string; version: string } {
  const parsed: unknown = JSON.parse(text);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("name" in parsed) ||
    typeof parsed.name !== "string" ||
    !("version" in parsed) ||
    typeof parsed.version !== "string"
  ) {
    throw new TypeError("Invalid fixture package.");
  }
  return { name: parsed.name, version: parsed.version };
}

function parseStringTags(text: string): Record<string, string> {
  const parsed: unknown = JSON.parse(text);
  if (!isStringRecord(parsed)) {
    throw new TypeError("Invalid fixture distribution tags.");
  }
  return parsed;
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((entry) => typeof entry === "string");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

test("publishes prereleases under their channel and moves next for each public package", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  const tags = mockRegistry("1.0.0-beta.2", "1.0.0-beta.1");
  publishRelease(root);

  expect([...tags.values()].map(({ next }) => next)).toEqual(["1.0.0-beta.2", "1.0.0-beta.2"]);
  expect(execFileSync).toHaveBeenCalledWith(
    "vp",
    expect.arrayContaining(["publish", "--tag", "beta"]),
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );

  vi.mocked(execFileSync).mockClear();
  publishRelease(root, "--sync-tags");

  expect(
    vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args.includes("dist-tag")),
  ).toBe(false);
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args.includes("publish"))).toBe(
    false,
  );
});

test("removes next on stable promotion and refuses to replace a newer preview", () => {
  const root = fixture("1.0.0", "latest");
  const tags = mockRegistry("1.0.0", "1.0.0-rc.1");
  publishRelease(root);

  expect([...tags.values()].map(({ next }) => next)).toEqual([undefined, undefined]);

  mockRegistry("1.0.0", "1.1.0-beta.1");
  vi.mocked(execFileSync).mockClear();

  expect(() => publishRelease(root)).toThrow("newer next");
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args.includes("publish"))).toBe(
    false,
  );
});

test("publishes a stable patch without replacing a newer prepared preview tag", () => {
  const root = fixture("0.20.2", "latest");
  writeFileSync(
    join(root, "release-channel.json"),
    JSON.stringify({ version: "0.20.2", npmTag: "latest", nextVersion: "1.0.0-beta.1" }),
  );
  const tags = mockRegistry("0.20.2", "1.0.0-beta.1");
  publishRelease(root);

  expect([...tags.values()].map(({ next }) => next)).toEqual(["1.0.0-beta.1", "1.0.0-beta.1"]);
  expect(
    vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args.includes("dist-tag")),
  ).toBe(false);

  mockRegistry("0.20.2", "1.0.0-beta.2");
  vi.mocked(execFileSync).mockClear();

  expect(() => publishRelease(root)).toThrow("newer next");
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args.includes("publish"))).toBe(
    false,
  );
});

test("fails if a post-publication next tag doesn't match", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  mockRegistry("1.0.0-beta.2", "1.0.0-beta.1");
  const registry = registryImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "dist-tag") return "";
    return registry(command, args, options);
  });
  vi.spyOn(console, "error").mockReturnValue(undefined);

  expect(() => publishRelease(root)).toThrow(
    "wasn't visible after 5 minutes: @cssdoc/core next = 1.0.0-beta.2",
  );
  expect(Atomics.wait).toHaveBeenCalledTimes(30);
});

test("retries a partially synchronized release without republishing", () => {
  const root = fixture("1.0.0-beta.2", "beta");
  const tags = mockRegistry("1.0.0-beta.2", "1.0.0-beta.1");
  const registry = registryImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "dist-tag" && args[3].startsWith("@cssdoc/index@")) {
      throw new Error("tag write failed");
    }
    return registry(command, args, options);
  });

  expect(() => publishRelease(root)).toThrow("tag write failed");
  expect(getPackageTags(tags, "@cssdoc/core").next).toBe("1.0.0-beta.2");

  vi.mocked(execFileSync).mockImplementation(registry);
  vi.mocked(execFileSync).mockClear();
  publishRelease(root, "--sync-tags");

  expect(getPackageTags(tags, "@cssdoc/index").next).toBe("1.0.0-beta.2");
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args.includes("publish"))).toBe(
    false,
  );
});

test("accepts a registry 404 only before publication, not during retry or verification", () => {
  const root = fixture("1.0.0", "latest");
  mockRegistry("1.0.0");
  const registry = registryImplementation();
  let published = false;
  const missing = Object.assign(new Error("not found"), {
    stdout: JSON.stringify({ error: { code: "ERR_PNPM_FETCH_404" } }),
  });
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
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
  const registry = registryImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "view") {
      throw Object.assign(new Error("registry unavailable"), {
        stdout: JSON.stringify({ error: { code: "ECONNREFUSED" } }),
      });
    }
    return registry(command, args, options);
  });

  expect(() => publishRelease(root)).toThrow("registry unavailable");
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args.includes("publish"))).toBe(
    false,
  );
});

test("publishes only downloaded archives and re-verifies provenance on a retry", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
  publishRelease(root);
  const firstPublishCalls = vi
    .mocked(execFileSync)
    .mock.calls.filter(([, args = []]) => args[1] === "publish");

  expect(firstPublishCalls.map(([, args = []]) => args[2])).toEqual([
    join(root, "core.tgz"),
    join(root, "index.tgz"),
  ]);
  expect(
    firstPublishCalls.some(([, args = []]) => args.includes("-r") || args.includes("pack")),
  ).toBe(false);

  vi.mocked(execFileSync).mockClear();
  publishRelease(root);

  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "publish")).toBe(
    false,
  );
  expect(downloadVerifiedNpmCandidates).toHaveBeenCalledTimes(2);
  expect(readNpmCandidates).not.toHaveBeenCalled();
});

test("rejects missing CI authorization before any registry mutation", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  vi.stubEnv("CSSDOC_CI_RUN_ID", "");

  expect(() => publishRelease(root)).toThrow("CSSDOC_CI_RUN_ID");
  expect(execFileSync).not.toHaveBeenCalled();
});

test("rejects mismatched existing package bytes before publishing any package", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
  const registry = registryImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "view" && args[2] === "@cssdoc/index" && args[3] === "versions") {
      return '["1.0.0-rc.1"]';
    }
    if (args[1] === "view" && args[3] === "dist.integrity") return '"sha512-wrong-bytes"';
    return registry(command, args, options);
  });

  expect(() => publishRelease(root)).toThrow("Published integrity mismatch: @cssdoc/index");
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "publish")).toBe(
    false,
  );
});

test("refuses to move latest backwards even when next has a newer preview", () => {
  const root = fixture("1.0.0", "latest");
  const tags = mockRegistry("1.0.0", "1.0.0-rc.1");
  getPackageTags(tags, "@cssdoc/core").latest = "1.0.1";

  expect(() => publishRelease(root)).toThrow("newer latest");
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "publish")).toBe(
    false,
  );
});

test("cleans downloaded bytes when publication fails", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
  const registry = registryImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "publish") throw new Error("publish failed");
    return registry(command, args, options);
  });

  expect(() => publishRelease(root)).toThrow("publish failed");
  expect(latestDownloadedCandidates().remove).toHaveBeenCalledOnce();
});

test("fails when the registry changes accepted tarball bytes after publication", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
  const registry = registryImplementation();
  let published = false;
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "publish") published = true;
    if (published && args[1] === "view" && args[3] === "dist.integrity") return '"sha512-altered"';
    return registry(command, args, options);
  });

  expect(() => publishRelease(root)).toThrow("Post-publication integrity mismatch");
  expect(Atomics.wait).not.toHaveBeenCalled();
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "dist-tag")).toBe(
    false,
  );
});

test("verifies repaired publication tags independently of next without republishing", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-rc.1");
  const registry = registryImplementation();
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "dist-tag" && args[4] === "rc") return "";
    return registry(command, args, options);
  });
  vi.spyOn(console, "error").mockReturnValue(undefined);

  expect(() => publishRelease(root)).toThrow(
    "wasn't visible after 5 minutes: @cssdoc/core rc = 1.0.0-rc.1",
  );
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "publish")).toBe(
    false,
  );
});

test("waits for newly published versions without republishing their archives", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
  const registry = registryImplementation();
  const staleReads = new Map<string, number>();
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "publish") {
      const { name } = parsePackage(readFileSync(args[2], "utf8"));
      staleReads.set(name, 2);
    }
    const remaining = staleReads.get(args[2]);
    if (args[1] === "view" && args[3] === "versions" && remaining !== undefined && remaining > 0) {
      staleReads.set(args[2], remaining - 1);
      return '["1.0.0-beta.2"]';
    }
    return registry(command, args, options);
  });

  publishRelease(root);

  expect(
    vi.mocked(execFileSync).mock.calls.filter(([, args = []]) => args[1] === "publish"),
  ).toHaveLength(2);
  expect(Atomics.wait).toHaveBeenCalledTimes(2);
});

test("submits the whole batch but doesn't move tags if versions never become visible", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
  const registry = registryImplementation();
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "view" && args[3] === "versions") return '["1.0.0-beta.2"]';
    return registry(command, args, options);
  });

  expect(() => publishRelease(root)).toThrow("wasn't visible after 20 minutes: npm package batch");
  expect(
    vi.mocked(execFileSync).mock.calls.filter(([, args = []]) => args[1] === "publish"),
  ).toHaveLength(2);
  expect(Atomics.wait).toHaveBeenCalledTimes(120);
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "dist-tag")).toBe(
    false,
  );
  expect(latestDownloadedCandidates().remove).toHaveBeenCalledOnce();
});

function stagedConflict(
  name = "@cssdoc/core",
  version = "1.0.0-rc.1",
  status = "409 Conflict",
): Error & { stdout: string } {
  return Object.assign(new Error("publish conflict"), {
    stdout: JSON.stringify({
      error: {
        code: "ERR_PNPM_FAILED_TO_PUBLISH",
        message:
          `Failed to publish package ${name}@${version} (status ${status}): ` +
          JSON.stringify({
            success: false,
            error: `Cannot publish over previously staged version "${version}".`,
          }),
      },
    }),
  });
}

test("waits for a staged conflict to become public with matching bytes without reuploading", () => {
  const root = fixture("1.0.0-rc.1", "rc");
  const tags = mockRegistry("1.0.0-rc.1", "1.0.0-beta.2", "@cssdoc/core");
  const registry = registryImplementation();
  let staged = false;
  let staleReads = 2;
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "publish") staged = true;
    if (staged && args[1] === "view" && args[3] === "versions" && staleReads-- > 0) {
      return '["1.0.0-beta.2"]';
    }
    return registry(command, args, options);
  });

  publishRelease(root);

  expect([...tags.values()].map(({ next }) => next)).toEqual(["1.0.0-rc.1", "1.0.0-rc.1"]);
  expect(
    vi.mocked(execFileSync).mock.calls.filter(([, args = []]) => args[1] === "publish"),
  ).toHaveLength(2);
  expect(Atomics.wait).toHaveBeenCalledOnce();
});

test.each(["mismatched", "pending"])(
  "never reuploads a staged conflict and requires matching public bytes: %s",
  (state) => {
    const root = fixture("1.0.0-rc.1", "rc");
    mockRegistry("1.0.0-rc.1", "1.0.0-beta.2", "@cssdoc/core");
    const registry = registryImplementation();
    let submitted = 0;
    const submissionCountsAtVerification: number[] = [];
    vi.spyOn(console, "error").mockReturnValue(undefined);
    vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
      if (args[1] === "publish") {
        submitted++;
        return registry(command, args, options);
      }
      if (args[1] === "view" && args[3] === "versions" && submitted > 0) {
        submissionCountsAtVerification.push(submitted);

        if (state === "pending") return '["1.0.0-beta.2"]';
      }
      if (args[1] === "view" && args[3] === "dist.integrity" && state === "mismatched") {
        return '"sha512-wrong-bytes"';
      }
      return registry(command, args, options);
    });

    expect(() => publishRelease(root)).toThrow(
      state === "mismatched"
        ? "Post-publication integrity mismatch"
        : "wasn't visible after 20 minutes",
    );
    expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "dist-tag")).toBe(
      false,
    );
    expect(submissionCountsAtVerification).toContain(2);
    expect(submissionCountsAtVerification).not.toContain(1);

    expect(submitted).toBe(2);
  },
);

test.each([
  stagedConflict("@cssdoc/index"),
  stagedConflict("@cssdoc/core", "1.0.0-rc.2"),
  stagedConflict("@cssdoc/core", "1.0.0-rc.1", "401 Unauthorized"),
  Object.assign(new Error("generic conflict"), {
    stdout: JSON.stringify({
      error: { code: "ERR_PNPM_FAILED_TO_PUBLISH", message: "409 Conflict" },
    }),
  }),
  Object.assign(new Error("malformed response"), { stdout: "not JSON" }),
  new Error("no captured output"),
  Object.assign(new Error("non-text output"), { stdout: Buffer.from("not JSON") }),
])("doesn't recover unrelated publication failures: %s", (failure) => {
  const root = fixture("1.0.0-rc.1", "rc");
  mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
  const registry = registryImplementation();
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (args[1] === "publish") throw failure;
    return registry(command, args, options);
  });

  expect(() => publishRelease(root)).toThrow(failure);
  expect(
    vi.mocked(execFileSync).mock.calls.filter(([, args = []]) => args[1] === "publish"),
  ).toHaveLength(1);
  expect(Atomics.wait).not.toHaveBeenCalled();
  expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "dist-tag")).toBe(
    false,
  );
});

test.each(["rc", "next"] as const)(
  "waits for %s tag propagation without repeating mutations",
  (tag) => {
    const root = fixture("1.0.0-rc.1", "rc");
    mockRegistry("1.0.0-rc.1", "1.0.0-beta.2");
    publishRelease(root);
    const registry = registryImplementation();
    const staleReads = new Map<string, number>();
    vi.mocked(execFileSync).mockClear();
    vi.spyOn(console, "error").mockReturnValue(undefined);
    vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
      if (args[1] === "view" && args[3] === "dist-tags") {
        const tags = parseStringTags(String(registry(command, args, options)));
        const remaining = staleReads.get(args[2]);
        if (remaining === undefined || remaining > 0) {
          tags[tag] = "1.0.0-beta.2";
          if (remaining !== undefined) staleReads.set(args[2], remaining - 1);
        }
        return JSON.stringify(tags);
      }
      if (args[1] === "dist-tag" && args[4] === tag) {
        const name = args[3].slice(0, args[3].lastIndexOf("@"));
        staleReads.set(name, 2);
      }
      return registry(command, args, options);
    });

    publishRelease(root, "--sync-tags");

    expect(
      vi.mocked(execFileSync).mock.calls.filter(([, args = []]) => args[1] === "dist-tag"),
    ).toHaveLength(2);
    expect(vi.mocked(execFileSync).mock.calls.some(([, args = []]) => args[1] === "publish")).toBe(
      false,
    );
    expect(Atomics.wait).toHaveBeenCalledTimes(4);
  },
);
