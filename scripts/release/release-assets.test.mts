import { execFileSync } from "node:child_process";
import type * as ChildProcess from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { packDocsCandidate } from "./docs-candidate.mts";
import { candidateCheckout, packFixtureArchive } from "./fixtures/candidate-checkout.mts";
import { removeFixtureDirectories } from "./fixtures/test-directories.mts";
import { packNpmCandidates, CandidateSet } from "./npm-candidates.mts";
import { readReleaseAssets, ReleaseAssets } from "./release-assets.mts";
import { sealReleaseAssets } from "./seal-release-assets.mts";
import { VSIX_TARGETS, vsixFilename } from "./vsix-targets.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));
const directories: string[] = [];
type FixtureChange = {
  evidence?: Record<string, unknown>;
  extraEditorFile?: boolean;
  zedManifest?: string | Uint8Array;
  wasm?: Uint8Array;
  npm?: Record<string, unknown>;
};
type Put = (path: string, bytes: string | Uint8Array) => void;
type CiContext = NonNullable<Parameters<typeof packNpmCandidates>[1]>;
const hash = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  removeFixtureDirectories(directories);
});

function producerPayloads(
  root: string,
  put: Put,
  execute: (command: string, args: string[], options?: { cwd?: string }) => string,
  change: FixtureChange,
): void {
  put("docs/.vitepress/dist/index.html", "<html>Verified site</html>");
  packDocsCandidate(root);
  for (const target of VSIX_TARGETS) {
    const bytes = Buffer.from(`installed VSIX candidate ${target}`);
    const directory =
      target === "linux-x64" ? ".release-artifacts/editor" : `.release-artifacts/vsix-${target}`;
    put(`${directory}/servers/vscode/${vsixFilename(target)}`, bytes);
    put(
      `${directory}/.release-artifacts/vsix-${target}-${hash(bytes)}.json`,
      JSON.stringify({
        version: "0.20.1001",
        serverVersion: "1.0.0",
        vscodeVersion: "1.125.0",
        target,
        installed: true,
        hover: true,
        semanticTokens: true,
        sha256: hash(bytes),
        ...(target === "linux-x64" ? change.evidence : {}),
      }),
    );
  }
  put(
    ".release-artifacts/editor/.release-artifacts/docs-candidate/docs.tar.gz",
    readFileSync(join(root, ".release-artifacts/docs-candidate/docs.tar.gz")),
  );
  if (change.extraEditorFile) put(".release-artifacts/editor/unexpected.txt", "unexpected");
  for (const [name, bytes] of Object.entries({
    "extension.toml": change.zedManifest ?? readFileSync(join(root, "servers/zed/extension.toml")),
    "extension.wasm": change.wasm ?? Buffer.from([0, 97, 115, 109, 13, 0, 1, 0]),
    LICENSE: "MIT",
    "README.md": "Install Zed.",
  })) {
    put(`.release-artifacts/zed-staging/${name}`, bytes);
  }
  const zedDirectory = join(root, ".release-artifacts/zed");
  mkdirSync(zedDirectory);
  execute("tar", [
    "-czf",
    join(zedDirectory, "cssdoc-zed-1.0.0.tar.gz"),
    "-C",
    join(root, ".release-artifacts/zed-staging"),
    "extension.toml",
    "extension.wasm",
    "LICENSE",
    "README.md",
  ]);
}

/** Commit the fixture package and editor source before creating release archives. */
function commitAssetSource(root: string, native: typeof ChildProcess, put: Put): void {
  put(
    "servers/vscode/package.json",
    JSON.stringify({ version: "0.20.1001", engines: { vscode: "^1.125.0" } }),
  );
  put("servers/zed/extension.toml", 'version = "1.0.0"\n');
  put("CHANGELOG.md", "# Changelog\n\nIntro.\n\n## v1.0.0\n\n### Fixes\n\n- Authored release.\n");
  put(".gitignore", ".release-artifacts/\ndocs/.vitepress/dist/\n");
  native.execFileSync("git", ["add", "."], { cwd: root });
  native.execFileSync(
    "git",
    [
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "-qm",
      "asset sources",
    ],
    { cwd: root },
  );
}

async function fixture(change: FixtureChange = {}) {
  const native = await vi.importActual<typeof ChildProcess>("node:child_process");
  const executeFixture = (command: string, args: string[], options?: { cwd?: string }) =>
    native.execFileSync(command, args, { ...options, encoding: "utf8" });
  const root = candidateCheckout(executeFixture, directories);
  const put: Put = (path, bytes) => {
    const destination = join(root, path);
    mkdirSync(join(destination, ".."), { recursive: true });
    writeFileSync(destination, bytes);
  };
  commitAssetSource(root, native, put);
  const context: CiContext = {
    repository: "thedannywahl/cssdoc",
    workflow: ".github/workflows/ci.yml",
    branch: "release/1.0",
    event: "push",
    runId: 123,
    runAttempt: 2,
  };
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (command === "vp") {
      if (typeof options.cwd !== "string") {
        throw new TypeError("Missing package working directory.");
      }
      return packFixtureArchive(executeFixture, [...args], options.cwd);
    }
    if (typeof command !== "string") throw new TypeError("Unexpected command type.");
    return native.execFileSync(command, args, options);
  });
  packNpmCandidates(root, context);
  const pointer = join(root, ".release-artifacts/npm/candidates.json");
  const npm = CandidateSet.assert(JSON.parse(readFileSync(pointer, "utf8")));
  producerPayloads(root, put, executeFixture, change);
  if (change.npm) writeFileSync(pointer, JSON.stringify({ ...npm, ...change.npm }));
  const extraTargets = VSIX_TARGETS.filter((target) => target !== "linux-x64");
  const families = [
    "npm-candidates",
    "editor-docs-candidates",
    "zed-candidates",
    ...extraTargets.map((target) => `vsix-${target}`),
  ];
  const zipDirectories = [
    "npm",
    "editor",
    "zed",
    ...extraTargets.map((target) => `vsix-${target}`),
  ];
  const archives = families.map((family, index) => {
    const zip = join(root, `.release-artifacts/${family}.zip`);
    native.execFileSync("zip", ["-qr", zip, "."], {
      cwd: join(root, ".release-artifacts", zipDirectories[index]),
    });
    const bytes = readFileSync(zip);
    return {
      bytes,
      metadata: {
        id: index + 1,
        name: `${family}-2`,
        expired: false,
        digest: `sha256:${hash(bytes)}`,
        workflow_run: { id: 123, head_sha: npm.sourceSha, head_branch: "release/1.0" },
      },
    };
  });
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (command !== "gh") {
      if (command === "vp") return "Vite+ fixture";
      if (typeof command !== "string") throw new TypeError("Unexpected command type.");
      return native.execFileSync(command, args, options);
    }
    if (args[1]?.includes("/artifacts?")) {
      return JSON.stringify([{ artifacts: archives.map(({ metadata }) => metadata) }]);
    }
    const id = Number(args[1].split("/").at(-2));
    return archives[id - 1].bytes;
  });
  vi.mocked(execFileSync).mockClear();
  return { root, context, npm, native };
}

test("seals every exact producer byte and binds source, tools, gates, and installed-host evidence", async () => {
  const { root, context, npm } = await fixture();
  const directory = sealReleaseAssets(root, context);
  const { manifest } = readReleaseAssets(root, directory);

  expect(manifest.ci).toEqual(context);
  expect(manifest.npm).toEqual(npm);
  expect(manifest.vsix.map(({ target }) => target).toSorted()).toEqual(
    [...VSIX_TARGETS].toSorted(),
  );
  expect(manifest.artifacts.map(({ kind }) => kind)).toEqual([
    "npm",
    "npm",
    "vsix",
    "vsix",
    "vsix",
    "vsix",
    "vsix",
    "zed",
    "docs",
    "notes",
  ]);

  for (const artifact of npm.artifacts) {
    expect(readFileSync(join(directory, artifact.filename))).toEqual(
      readFileSync(join(root, ".release-artifacts/npm", npm.directory, artifact.filename)),
    );
  }

  expect(readFileSync(join(directory, "release-notes.md"), "utf8")).toBe(
    "### Fixes\n\n- Authored release.\n",
  );
  expect(vi.mocked(execFileSync).mock.calls.filter(([command]) => command === "gh")).toHaveLength(
    14,
  );
  expect(vi.mocked(execFileSync).mock.calls.filter(([command]) => command === "vp")).toEqual([
    ["vp", ["--version"], { encoding: "utf8" }],
  ]);
  expect(() => sealReleaseAssets(root, context)).toThrow("EEXIST");
});

test.each([
  [{ extraEditorFile: true }, "artifact ZIP members"],
  [{ evidence: { sha256: "a".repeat(64) } }, "installed-host evidence"],
  [{ evidence: { vscodeVersion: "1.126.0" } }, "Installed VSIX evidence"],
  [{ zedManifest: 'version = "0.19.0"\n' }, "manifest differs"],
  [{ wasm: Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]) }, "WASI2 component"],
  [{ npm: { dirty: true } }, "clean CI evidence"],
])(
  "rejects incorrect producer payloads before retaining a manifest: %j",
  async (change, message) => {
    const { root, context } = await fixture(change);

    expect(() => sealReleaseAssets(root, context)).toThrow(message);
  },
);

test.each([
  ["source", "source/version/CI identity"],
  ["duplicate", "release asset inventory"],
  ["missing", "release asset inventory"],
  ["kind", "release asset inventory"],
  ["npm-hash", "verified npm candidates"],
  ["npm-size", "verified npm candidates"],
  ["npm-path", "Unsafe npm"],
  ["collision", "duplicate release asset filenames"],
  ["gate", "must be true"],
  ["vsix-target", "Installed VSIX evidence"],
  ["vsix-hash", "installed-host evidence"],
  ["tampered", "checksum mismatch"],
  ["extra", "directory inventory"],
  ["symlink", "regular file"],
  ["notes", "prepared source"],
])("rejects altered sealed records or bytes: %s", async (change: string, message: string) => {
  const { root, context } = await fixture();
  const directory = sealReleaseAssets(root, context);
  const pointer = join(directory, "release-manifest.json");
  const manifest = ReleaseAssets.assert(JSON.parse(readFileSync(pointer, "utf8")));
  const alterations: Record<string, () => void> = {
    source: () => {
      manifest.sourceSha = "a".repeat(40);
    },
    duplicate: () => manifest.artifacts.push(manifest.artifacts[0]),
    missing: () => manifest.artifacts.pop(),
    kind: () => {
      manifest.artifacts[0].kind = "docs";
    },
    "npm-hash": () => {
      manifest.npm.artifacts[0].sha256 = "a".repeat(64);
    },
    "npm-size": () => {
      manifest.npm.artifacts[0].size += 1;
    },
    "npm-path": () => {
      manifest.npm.directory = "../outside";
    },
    collision: () => {
      manifest.npm.artifacts[0].filename = "cssdoc-linux-x64.vsix";
    },
    gate: () => {
      Object.assign(manifest.gates, { search: false });
    },
    "vsix-target": () => {
      manifest.vsix[0].target = manifest.vsix[1].target;
    },
    "vsix-hash": () => {
      manifest.vsix[0].sha256 = "a".repeat(64);
    },
    tampered: () => writeFileSync(join(directory, "cssdoc-linux-x64.vsix"), "tampered"),
    extra: () => writeFileSync(join(directory, "unexpected.txt"), "extra"),
    symlink: () => {
      rmSync(join(directory, "cssdoc-linux-x64.vsix"));
      symlinkSync(join(directory, "docs.tar.gz"), join(directory, "cssdoc-linux-x64.vsix"));
    },
    notes: () => {
      const bytes = Buffer.from("Unrelated release notes.\n");
      writeFileSync(join(directory, "release-notes.md"), bytes);
      const notes = manifest.artifacts.find(({ kind }) => kind === "notes");
      if (!notes) throw new Error("Missing notes fixture.");
      Object.assign(notes, { size: bytes.length, sha256: hash(bytes) });
    },
  };
  alterations[change]();
  writeFileSync(pointer, JSON.stringify(manifest));

  expect(() => readReleaseAssets(root, directory)).toThrow(message);
});

test("rejects non-regular sealed inputs, unsupported editor engines, and changed source", async () => {
  const { root, context } = await fixture();
  const directory = sealReleaseAssets(root, context);
  const alias = join(root, ".release-artifacts/sealed-alias");
  symlinkSync(directory, alias);

  expect(() => readReleaseAssets(root, alias)).toThrow("Unsafe release asset directory");

  const pointer = join(directory, "release-manifest.json");
  const saved = readFileSync(pointer);
  rmSync(pointer);
  const copy = join(root, ".release-artifacts/manifest-copy.json");
  writeFileSync(copy, saved);
  symlinkSync(copy, pointer);

  expect(() => readReleaseAssets(root, directory)).toThrow("regular file");

  rmSync(pointer);
  writeFileSync(pointer, saved);
  const editor = join(root, "servers/vscode/package.json");
  const source = readFileSync(editor);
  writeFileSync(editor, JSON.stringify({ version: "0.20.1001", engines: { vscode: ">=1.125.0" } }));

  expect(() => readReleaseAssets(root, directory)).toThrow("Unsupported editor");

  writeFileSync(editor, source);
  writeFileSync(
    join(root, "packages/core/package.json"),
    '{"name":"@cssdoc/core","version":"1.0.1"}',
  );

  expect(() => readReleaseAssets(root, directory)).toThrow("Source changed");
});

test("rejects a non-CI CLI invocation explicitly", async () => {
  const { root, native } = await fixture();

  expect(() =>
    native.execFileSync(
      process.execPath,
      [fileURLToPath(new URL("./seal-release-assets.mts", import.meta.url))],
      { cwd: root, env: { ...process.env, GITHUB_ACTIONS: "false" }, stdio: "pipe" },
    ),
  ).toThrow("read-only CI workflow");
});
