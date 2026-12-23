import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { VSIX_TARGETS, vsixFilename } from "../vsix-targets.mts";
import { candidateCheckout, packFixtureArchive } from "./candidate-checkout.mts";

/** Execute fixture commands while keeping their results independently controllable. */
type FixtureExecute = (
  command: string,
  args: string[],
  options?: { cwd?: string; encoding?: BufferEncoding },
) => string;
/** Release workflow identity bound into every fixture asset. */
type CiContext = {
  repository: string;
  workflow: string;
  branch: string;
  event: string;
  runId: number;
  runAttempt: number;
};
/** Artifact families represented by the sealed release manifest. */
type ArtifactKind = "npm" | "vsix" | "zed" | "docs" | "notes";
/** Archive metadata retained after byte size and hash calculation. */
type SealedFile =
  | {
      kind: "npm";
      filename: string;
      name: string;
      version: string;
      size: number;
      sha256: string;
    }
  | {
      kind: Exclude<ArtifactKind, "npm">;
      filename: string;
      size: number;
      sha256: string;
    };
/** npm archive metadata in the candidate-set contract. */
type NpmArtifact = {
  filename: string;
  name: string;
  version: string;
  size: number;
  sha256: string;
};
/** Candidate-set metadata consumed by the release verification pipeline. */
type NpmManifest = {
  schemaVersion: number;
  sourceSha: string;
  dirty: boolean;
  node: string;
  platform: string;
  architecture: string;
  directory: string;
  ci: CiContext;
  artifacts: NpmArtifact[];
};
/** Complete release manifest used by sealed-asset tests. */
type FixtureManifest = {
  [key: string]: unknown;
  ci: CiContext;
  npm: NpmManifest;
  artifacts: Array<{ kind: ArtifactKind; filename: string; size: number; sha256: string }>;
};

/** Produce real opaque editor/docs archives independently of the download implementation. */
function auxiliaryPayloads(
  root: string,
  execute: FixtureExecute,
  output: string,
  version: string,
): Array<{ kind: "vsix" | "zed" | "docs" | "notes"; filename: string }> {
  const docs = join(output, "docs.tar.gz");
  const staging = join(root, ".release-artifacts/docs-staging");
  mkdirSync(staging);
  writeFileSync(join(staging, "index.html"), "<html>Verified documentation.</html>");
  execute("tar", ["-czf", docs, "-C", staging, "."]);
  const zedStaging = join(root, ".release-artifacts/zed-staging");
  mkdirSync(zedStaging);
  for (const [name, bytes] of Object.entries({
    "extension.toml": readFileSync(join(root, "servers/zed/extension.toml")),
    "extension.wasm": Buffer.from([0, 97, 115, 109, 13, 0, 1, 0]),
    LICENSE: "MIT",
    "README.md": "Install Zed.",
  })) {
    writeFileSync(join(zedStaging, name), bytes);
  }
  const zed = join(output, `cssdoc-zed-${version}.tar.gz`);
  execute("tar", [
    "-czf",
    zed,
    "-C",
    zedStaging,
    "extension.toml",
    "extension.wasm",
    "LICENSE",
    "README.md",
  ]);
  const vsixFiles = VSIX_TARGETS.map((target) => {
    const filename = vsixFilename(target);
    writeFileSync(join(output, filename), `installed fixture VSIX ${target}`);
    return { kind: "vsix" as const, filename };
  });
  writeFileSync(join(output, "release-notes.md"), "- Authored release.\n");
  return [
    ...vsixFiles,
    { kind: "zed", filename: `cssdoc-zed-${version}.tar.gz` },
    { kind: "docs", filename: "docs.tar.gz" },
    { kind: "notes", filename: "release-notes.md" },
  ];
}

/** Create a committed source and complete sealed asset set without running preparation or installs. */
export function sealedCheckout(
  execute: FixtureExecute,
  directories: string[],
  version = "1.0.0",
  branch = "release/1.0",
): {
  root: string;
  context: CiContext;
  sourceSha: string;
  manifest: FixtureManifest;
  output: string;
} {
  const { root, sourceSha } = committedAssetSource(execute, directories, version);
  const context = {
    repository: "thedannywahl/cssdoc",
    workflow: ".github/workflows/ci.yml",
    branch,
    event: "push",
    runId: 123,
    runAttempt: 2,
  };
  const output = join(root, ".release-artifacts/sealed");
  mkdirSync(output, { recursive: true });
  const entries: Array<{ kind: "npm"; filename: string; name: string; version: string }> = [
    "core",
    "html",
  ].map((name) => {
    const filename = `cssdoc-${name}-${version}.tgz`;
    packFixtureArchive(
      execute,
      ["pm", "pack", "--out", join(output, filename)],
      join(root, "packages", name),
    );
    return { kind: "npm", filename, name: `@cssdoc/${name}`, version };
  });
  const files: SealedFile[] = [
    ...entries,
    ...auxiliaryPayloads(root, execute, output, version),
  ].map((entry): SealedFile => {
    const bytes = readFileSync(join(output, entry.filename));
    return {
      ...entry,
      size: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  });
  const npm: NpmManifest = {
    schemaVersion: 1,
    sourceSha,
    dirty: false,
    node: process.version,
    platform: process.platform,
    architecture: process.arch,
    directory: "pack-fixture",
    ci: context,
    artifacts: files
      .filter((file): file is Extract<SealedFile, { kind: "npm" }> => file.kind === "npm")
      .map(({ kind: _kind, ...artifact }) => artifact),
  };
  const manifest = fixtureManifest(npm, files, version);
  writeFileSync(join(output, "release-manifest.json"), JSON.stringify(manifest));
  return { root, context, sourceSha, manifest, output };
}

/** Create the committed package and editor source used to construct sealed artifacts. */
function committedAssetSource(execute: FixtureExecute, directories: string[], version: string) {
  const root = candidateCheckout(execute, directories, version);
  mkdirSync(join(root, "servers/vscode"), { recursive: true });
  mkdirSync(join(root, "servers/zed"), { recursive: true });
  writeFileSync(
    join(root, "servers/vscode/package.json"),
    JSON.stringify({ version: "0.20.1001", engines: { vscode: "^1.125.0" } }),
  );
  writeFileSync(join(root, "servers/zed/extension.toml"), `version = "${version}"\n`);
  writeFileSync(
    join(root, "CHANGELOG.md"),
    `# Changelog\n\n## v${version}\n\n- Authored release.\n`,
  );
  execute("git", ["add", "."], { cwd: root });
  execute(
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
  const sourceSha = execute("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  return { root, sourceSha };
}

/** Bind all fixture bytes to the same source and producer identity. */
function fixtureManifest(npm: NpmManifest, files: SealedFile[], version: string): FixtureManifest {
  const vsix = files.filter((file) => file.kind === "vsix");
  if (vsix.length !== VSIX_TARGETS.length) throw new Error("Missing VSIX fixture.");
  return {
    schemaVersion: 2,
    sourceSha: npm.sourceSha,
    version,
    editorVersion: "0.20.1001",
    ci: npm.ci,
    node: process.version,
    vitePlus: "Vite+ fixture",
    platform: process.platform,
    architecture: process.arch,
    gates: { packages: true, smoke: true, vsix: true, zed: true, search: true },
    npm,
    vsix: vsix.map((file, index) => {
      const target = VSIX_TARGETS[index];
      if (!target) throw new Error("Missing VSIX target fixture.");
      return {
        version: "0.20.1001",
        serverVersion: version,
        vscodeVersion: "1.125.0",
        target,
        installed: true,
        hover: true,
        semanticTokens: true,
        sha256: file.sha256,
      };
    }),
    artifacts: files.map(({ kind, filename, size, sha256 }) => ({ kind, filename, size, sha256 })),
  };
}

/** Provide offline authoritative API responses to actual CLI subprocesses. */
export function installGhResponses(
  root: string,
  responses: Record<string, { file?: string; json?: string }>,
): string {
  const directory = join(root, ".release-artifacts/bin");
  mkdirSync(directory);
  const data = join(directory, "responses.json");
  writeFileSync(data, JSON.stringify(responses));
  // The executable shim is intentionally plain JavaScript: Node invokes this extensionless fixture as `gh`.
  writeFileSync(
    join(directory, "gh"),
    `#!${process.execPath}
const fs = require("node:fs");
const responses = JSON.parse(fs.readFileSync(${JSON.stringify(data)}, "utf8"));
const response = responses[process.argv[3]];
if (!response) throw new Error("Unexpected fixture endpoint: " + process.argv[3]);
process.stdout.write(response.file ? fs.readFileSync(response.file) : response.json);
`,
    { mode: 0o755 },
  );
  return directory;
}
