import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { candidateCheckout, packFixtureArchive } from "./candidate-checkout.mjs";

/** Produce real opaque editor/docs archives independently of the download implementation. */
function auxiliaryPayloads(root, execute, output, version) {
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
  writeFileSync(join(output, "cssdoc.vsix"), "installed fixture VSIX");
  writeFileSync(join(output, "release-notes.md"), "- Authored release.\n");
  return [
    { kind: "vsix", filename: "cssdoc.vsix" },
    { kind: "zed", filename: `cssdoc-zed-${version}.tar.gz` },
    { kind: "docs", filename: "docs.tar.gz" },
    { kind: "notes", filename: "release-notes.md" },
  ];
}

/** Create a committed source and complete sealed asset set without running preparation or installs. */
export function sealedCheckout(execute, directories, version = "1.0.0", branch = "release/1.0") {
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
  const entries = ["core", "html"].map((name) => {
    const filename = `cssdoc-${name}-${version}.tgz`;
    packFixtureArchive(
      execute,
      ["pm", "pack", "--out", join(output, filename)],
      join(root, "packages", name),
    );
    return { kind: "npm", filename, name: `@cssdoc/${name}`, version };
  });
  const files = [...entries, ...auxiliaryPayloads(root, execute, output, version)].map((entry) => {
    const bytes = readFileSync(join(output, entry.filename));
    return {
      ...entry,
      size: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  });
  const npm = {
    schemaVersion: 1,
    sourceSha,
    dirty: false,
    node: process.version,
    platform: process.platform,
    architecture: process.arch,
    directory: "pack-fixture",
    ci: context,
    artifacts: files.slice(0, 2).map(({ kind: _kind, ...artifact }) => artifact),
  };
  const manifest = fixtureManifest(npm, files, version);
  writeFileSync(join(output, "release-manifest.json"), JSON.stringify(manifest));
  return { root, context, sourceSha, manifest, output };
}

/** Bind all fixture bytes to the same source and producer identity. */
function fixtureManifest(npm, files, version) {
  return {
    schemaVersion: 1,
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
    vsix: {
      version: "0.20.1001",
      serverVersion: version,
      vscodeVersion: "1.125.0",
      installed: true,
      hover: true,
      sha256: files.find(({ kind }) => kind === "vsix").sha256,
    },
    artifacts: files.map(({ kind, filename, size, sha256 }) => ({ kind, filename, size, sha256 })),
  };
}

/** Provide offline authoritative API responses to actual CLI subprocesses. */
export function installGhResponses(root, responses) {
  const directory = join(root, ".release-artifacts/bin");
  mkdirSync(directory);
  const data = join(directory, "responses.json");
  writeFileSync(data, JSON.stringify(responses));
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
