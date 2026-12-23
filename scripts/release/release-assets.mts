import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { type } from "arktype";

import { ciProvenanceDefinition } from "./ci-provenance.mts";
import { assertSafeDocsArchive } from "./docs-candidate.mts";
import { assertCandidatePaths, CandidateSet, readNpmCandidates } from "./npm-candidates.mts";
import { readRootReleaseNotes } from "./release-notes.mts";
import { VsixEvidence } from "./vsix-evidence.mts";
import { isVsixTarget, VSIX_TARGETS, vsixFilename } from "./vsix-targets.mts";
import { assertZedCandidate } from "./zed-candidate.mts";

/** Complete byte inventory; CI success is authorized independently through Actions. */
const baseAssetSetDefinition = {
  schemaVersion: "2",
  sourceSha: "string.hex == 40",
  version: "string.semver",
  editorVersion: "string.semver",
  node: "string",
  vitePlus: "string",
  platform: "string",
  architecture: "string",
  gates: {
    packages: "true",
    smoke: "true",
    vsix: "true",
    zed: "true",
    search: "true",
  },
  artifacts: [
    {
      kind: "'npm' | 'vsix' | 'zed' | 'docs' | 'notes'",
      filename: "string",
      size: "number.integer > 0",
      sha256: "string.hex == 64",
    },
    "[]",
  ],
} as const;
/** Imported schemas retain explicit declaration identities. */
const assetSetDefinition: typeof baseAssetSetDefinition & {
  readonly ci: typeof ciProvenanceDefinition;
  readonly npm: typeof CandidateSet;
  readonly vsix: [typeof VsixEvidence, "[]"];
} = {
  ...baseAssetSetDefinition,
  ci: ciProvenanceDefinition,
  npm: CandidateSet,
  vsix: [VsixEvidence, "[]"],
};

/** Shared producer/consumer record for exact release bytes. */
export const ReleaseAssets: type.instantiate<typeof assetSetDefinition> = type(assetSetDefinition);

/** One inventory entry, derived from its runtime contract. */
type Asset = (typeof ReleaseAssets.infer)["artifacts"][number];

/** Source-owned versions, including the separately allocated editor version. */
export function releaseAssetVersions(root: string): {
  version: string;
  editorVersion: string;
  vscodeVersion: string;
} {
  const { version } = type({ version: "string.semver" }).assert(
    JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
  );
  const editor = type({ version: "string.semver", engines: { vscode: "string" } }).assert(
    JSON.parse(readFileSync(join(root, "servers/vscode/package.json"), "utf8")),
  );
  if (!editor.engines.vscode.startsWith("^")) throw new Error("Unsupported editor engine range.");
  const vscodeVersion = type("string.semver").assert(editor.engines.vscode.slice(1));
  return { version, editorVersion: editor.version, vscodeVersion };
}

/** Closed filename/kind contract, independent of archive-supplied output paths. */
export function releaseAssetFiles(
  manifest: typeof ReleaseAssets.infer,
): Array<Pick<Asset, "kind" | "filename">> {
  assertCandidatePaths(manifest.npm);
  const files: Array<Pick<Asset, "kind" | "filename">> = [
    ...manifest.npm.artifacts.map(({ filename }) => ({ kind: "npm" as const, filename })),
    ...VSIX_TARGETS.map((target) => ({ kind: "vsix" as const, filename: vsixFilename(target) })),
    { kind: "zed", filename: `cssdoc-zed-${manifest.version}.tar.gz` },
    { kind: "docs", filename: "docs.tar.gz" },
    { kind: "notes", filename: "release-notes.md" },
  ];
  if (
    new Set(files.map((file) => file.filename)).size !== files.length ||
    files.some(
      ({ filename }) =>
        basename(filename) !== filename ||
        filename.includes("\\") ||
        filename.includes(":") ||
        ["", ".", "..", "release-manifest.json"].includes(filename),
    )
  ) {
    throw new Error("Unsafe or duplicate release asset filenames.");
  }
  return files;
}

/** Validate identity before any archive-supplied filename is materialized. */
function assertReleaseAssetManifest(root: string, manifest: typeof ReleaseAssets.infer): void {
  const sourceSha = execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  const versions = releaseAssetVersions(root);
  const actual = [
    manifest.sourceSha,
    manifest.npm.sourceSha,
    manifest.npm.dirty,
    manifest.npm.ci,
    manifest.version,
    manifest.editorVersion,
    manifest.node,
    manifest.platform,
    manifest.architecture,
  ];
  const expected = [
    sourceSha,
    sourceSha,
    false,
    manifest.ci,
    versions.version,
    versions.editorVersion,
    manifest.npm.node,
    manifest.npm.platform,
    manifest.npm.architecture,
  ];
  if (!isDeepStrictEqual(actual, expected)) {
    throw new Error("Release assets lack matching clean source/version/CI identity.");
  }
  const targets = manifest.vsix.map(({ target }) => target).toSorted();
  if (
    !isDeepStrictEqual(targets, [...VSIX_TARGETS].toSorted()) ||
    manifest.vsix.some(
      (evidence) =>
        !isVsixTarget(evidence.target) ||
        evidence.version !== versions.editorVersion ||
        evidence.serverVersion !== versions.version ||
        evidence.vscodeVersion !== versions.vscodeVersion,
    )
  ) {
    throw new Error("Installed VSIX evidence doesn't cover the current desktop targets.");
  }
}

/** Require the exact kind/filename inventory and producer-bound checksums. */
function assertAssetInventory(manifest: typeof ReleaseAssets.infer): void {
  const files = releaseAssetFiles(manifest);
  const expected = files.map(({ kind, filename }) => `${kind}:${filename}`).toSorted();
  const actual = manifest.artifacts.map(({ kind, filename }) => `${kind}:${filename}`).toSorted();
  if (!isDeepStrictEqual(actual, expected)) {
    throw new Error("Missing, unexpected, or duplicate release asset inventory.");
  }
  const assets = new Map(
    manifest.artifacts.map(({ filename, sha256, size }) => [filename, { sha256, size }]),
  );
  for (const npm of manifest.npm.artifacts) {
    if (!isDeepStrictEqual(assets.get(npm.filename), { sha256: npm.sha256, size: npm.size })) {
      throw new Error("Release asset inventory differs from verified npm candidates.");
    }
  }
  for (const evidence of manifest.vsix) {
    if (!isVsixTarget(evidence.target)) {
      throw new Error("Release assets contain an unsupported VSIX target.");
    }
    const installedVsix = assets.get(vsixFilename(evidence.target));
    if (installedVsix?.sha256 !== evidence.sha256) {
      throw new Error(`VSIX asset doesn't match installed-host evidence: ${evidence.target}`);
    }
  }
}

/** Read only regular immutable files whose size and checksum agree with their inventory. */
function assertAssetBytes(directory: string, asset: Asset): void {
  const path = join(directory, asset.filename);
  if (!lstatSync(path).isFile()) throw new Error("Release asset isn't a regular file.");
  const bytes = readFileSync(path);
  if (
    bytes.length !== asset.size ||
    createHash("sha256").update(bytes).digest("hex") !== asset.sha256
  ) {
    throw new Error(`Release asset checksum mismatch: ${asset.filename}`);
  }
}

/** Inspect packed npm bytes without repacking or changing the flat promoted inventory. */
function assertNpmAssets(
  root: string,
  directory: string,
  manifest: typeof ReleaseAssets.infer,
): void {
  using temporary = mkdtempDisposableSync(join(tmpdir(), "cssdoc-asset-npm-"));
  const packages = join(temporary.path, manifest.npm.directory);
  mkdirSync(packages);
  writeFileSync(join(temporary.path, "candidates.json"), JSON.stringify(manifest.npm), {
    flag: "wx",
  });
  for (const asset of manifest.npm.artifacts) {
    writeFileSync(join(packages, asset.filename), readFileSync(join(directory, asset.filename)), {
      flag: "wx",
    });
  }
  readNpmCandidates(root, temporary.path);
}

/** Reject every filesystem type, byte mismatch, or payload that differs from the source. */
export function readReleaseAssets(
  root: string,
  directory: string,
): { manifest: typeof ReleaseAssets.infer; directory: string } {
  if (!lstatSync(directory).isDirectory()) throw new Error("Unsafe release asset directory.");
  const pointer = join(directory, "release-manifest.json");
  if (!lstatSync(pointer).isFile()) throw new Error("Release manifest isn't a regular file.");
  const manifest = ReleaseAssets.assert(JSON.parse(readFileSync(pointer, "utf8")));
  assertReleaseAssetManifest(root, manifest);
  assertAssetInventory(manifest);
  const files = [
    ...releaseAssetFiles(manifest).map((file) => file.filename),
    "release-manifest.json",
  ];
  const actual = readdirSync(directory);
  if (actual.length !== files.length || actual.some((file) => !files.includes(file))) {
    throw new Error("Unexpected release asset directory inventory.");
  }
  for (const asset of manifest.artifacts) {
    assertAssetBytes(directory, asset);
  }
  assertNpmAssets(root, directory, manifest);
  assertSafeDocsArchive(join(directory, "docs.tar.gz"));
  assertZedCandidate(root, join(directory, `cssdoc-zed-${manifest.version}.tar.gz`));
  if (
    readFileSync(join(directory, "release-notes.md"), "utf8") !==
    readRootReleaseNotes(root, manifest.version)
  ) {
    throw new Error("Release summary differs from the prepared source.");
  }
  return { manifest, directory };
}
