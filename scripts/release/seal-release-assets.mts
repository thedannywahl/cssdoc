import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { artifactBufferLimit, downloadCiArtifact } from "./ci-artifact.mts";
import { candidateCiProvenance, CiProvenance } from "./ci-provenance.mts";
import { materializeNpmCandidates } from "./download-npm-candidates.mts";
import { readNpmCandidates } from "./npm-candidates.mts";
import { readReleaseAssets, ReleaseAssets, releaseAssetVersions } from "./release-assets.mts";
import { readRootReleaseNotes } from "./release-notes.mts";
import { VsixEvidence } from "./vsix-evidence.mts";

/** Require the complete known ZIP inventory, including only optional parent directory entries. */
function assertCandidateZip(zip: string, files: string[]): void {
  const allowed = new Set(files);
  for (const file of files) {
    const segments = file.split("/");
    for (let index = 1; index < segments.length; index++) {
      allowed.add(`${segments.slice(0, index).join("/")}/`);
    }
  }
  const entries = execFileSync("unzip", ["-Z1", zip], {
    encoding: "utf8",
    maxBuffer: artifactBufferLimit,
  })
    .trimEnd()
    .split("\n");
  if (
    new Set(entries).size !== entries.length ||
    entries.some((entry) => !allowed.has(entry)) ||
    files.some((file) => !entries.includes(file))
  ) {
    throw new Error("Unexpected, missing, or duplicate candidate ZIP members.");
  }
}

/** Read a single known member without extracting archive-controlled paths. */
function zipMember(zip: string, member: string): Buffer {
  return execFileSync("unzip", ["-p", zip, member], { maxBuffer: artifactBufferLimit });
}

/** Publish the checked inventory only into a new repository-owned output directory. */
function retainSealedAssets(
  root: string,
  staged: string,
  manifest: typeof ReleaseAssets.infer,
): string {
  const parent = join(root, ".release-artifacts");
  mkdirSync(parent, { recursive: true });
  if (!lstatSync(parent).isDirectory()) throw new Error("Unsafe release artifact directory.");
  const output = join(parent, "release");
  mkdirSync(output);
  for (const filename of [
    ...manifest.artifacts.map((asset) => asset.filename),
    "release-manifest.json",
  ]) {
    writeFileSync(join(output, filename), readFileSync(join(staged, filename)), { flag: "wx" });
  }
  return output;
}

/** Seal only this run's verified producer bytes; publication authorization runs later. */
export function sealReleaseAssets(root: string, input: unknown): string {
  const context = CiProvenance.assert(input);
  if (context.event === "pull_request") {
    throw new Error("Sealed release assets require branch-produced candidates.");
  }
  const sourceSha = execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  const versions = releaseAssetVersions(root);
  using temporary = mkdtempDisposableSync(join(tmpdir(), "cssdoc-seal-assets-"));
  const npmZip = downloadCiArtifact(context, sourceSha, "npm-candidates", temporary.path);
  const npm = materializeNpmCandidates(npmZip, temporary.path);
  if (npm.dirty || npm.sourceSha !== sourceSha || !isDeepStrictEqual(npm.ci, context)) {
    throw new Error("Candidate producers lack matching clean CI evidence.");
  }
  const packages = readNpmCandidates(root, temporary.path);
  const editorZip = downloadCiArtifact(
    context,
    sourceSha,
    "editor-docs-candidates",
    temporary.path,
  );
  const vsixBytes = zipMember(editorZip, "servers/vscode/cssdoc.vsix");
  const vsixHash = createHash("sha256").update(vsixBytes).digest("hex");
  const report = `.release-artifacts/vsix-${vsixHash}.json`;
  const docs = ".release-artifacts/docs-candidate/docs.tar.gz";
  assertCandidateZip(editorZip, ["servers/vscode/cssdoc.vsix", report, docs]);
  const vsix = VsixEvidence.assert(JSON.parse(zipMember(editorZip, report).toString("utf8")));
  const zedZip = downloadCiArtifact(context, sourceSha, "zed-candidates", temporary.path);
  const zed = `cssdoc-zed-${versions.version}.tar.gz`;
  assertCandidateZip(zedZip, [zed]);
  const payloads = [
    ...npm.artifacts.map((asset) => ({
      kind: "npm" as const,
      filename: asset.filename,
      bytes: readFileSync(join(packages.directory, asset.filename)),
    })),
    { kind: "vsix" as const, filename: "cssdoc.vsix", bytes: vsixBytes },
    { kind: "zed" as const, filename: zed, bytes: zipMember(zedZip, zed) },
    { kind: "docs" as const, filename: "docs.tar.gz", bytes: zipMember(editorZip, docs) },
    {
      kind: "notes" as const,
      filename: "release-notes.md",
      bytes: Buffer.from(readRootReleaseNotes(root, versions.version)),
    },
  ];
  const manifest = ReleaseAssets.assert({
    schemaVersion: 1,
    sourceSha,
    version: versions.version,
    editorVersion: versions.editorVersion,
    ci: context,
    node: npm.node,
    vitePlus: execFileSync("vp", ["--version"], { encoding: "utf8" }).trim(),
    platform: npm.platform,
    architecture: npm.architecture,
    gates: { packages: true, smoke: true, vsix: true, zed: true, search: true },
    npm,
    vsix,
    artifacts: payloads.map(({ kind, filename, bytes }) => ({
      kind,
      filename,
      size: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    })),
  });
  const staged = join(temporary.path, "sealed");
  mkdirSync(staged);
  for (const payload of payloads) {
    writeFileSync(join(staged, payload.filename), payload.bytes, { flag: "wx" });
  }
  writeFileSync(join(staged, "release-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, {
    flag: "wx",
  });
  readReleaseAssets(root, staged);
  return retainSealedAssets(root, staged, manifest);
}

if (import.meta.main) {
  const context = candidateCiProvenance(process.cwd());
  if (!context) throw new Error("Asset sealing must run in the read-only CI workflow.");
  sealReleaseAssets(process.cwd(), context);
}
