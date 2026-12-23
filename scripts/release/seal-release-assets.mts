import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { artifactBufferLimit, assertArtifactZip, downloadCiArtifact } from "./ci-artifact.mts";
import { candidateCiProvenance, CiProvenance } from "./ci-provenance.mts";
import { materializeNpmCandidates } from "./download-npm-candidates.mts";
import { readNpmCandidates } from "./npm-candidates.mts";
import { readReleaseAssets, ReleaseAssets, releaseAssetVersions } from "./release-assets.mts";
import { readRootReleaseNotes } from "./release-notes.mts";
import { VsixEvidence } from "./vsix-evidence.mts";
import { VSIX_TARGETS, vsixFilename } from "./vsix-targets.mts";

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

/** Bind every platform package to its hash-bound installed-host evidence. */
function collectVsixCandidates(
  context: Parameters<typeof downloadCiArtifact>[0],
  sourceSha: string,
  editorZip: string,
  directory: string,
): {
  packages: Array<{
    target: (typeof VSIX_TARGETS)[number];
    filename: string;
    bytes: Buffer;
  }>;
  evidence: Array<typeof VsixEvidence.infer>;
} {
  const packages: Array<{
    target: (typeof VSIX_TARGETS)[number];
    filename: string;
    bytes: Buffer;
  }> = [];
  const evidenceEntries: Array<typeof VsixEvidence.infer> = [];
  const docs = ".release-artifacts/docs-candidate/docs.tar.gz";
  for (const target of VSIX_TARGETS) {
    const filename = vsixFilename(target);
    const member = `servers/vscode/${filename}`;
    const archive =
      target === "linux-x64"
        ? editorZip
        : downloadCiArtifact(context, sourceSha, `vsix-${target}`, directory);
    const bytes = zipMember(archive, member);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const report = `.release-artifacts/vsix-${target}-${sha256}.json`;
    assertArtifactZip(archive, target === "linux-x64" ? [member, report, docs] : [member, report]);
    const reportEvidence = VsixEvidence.assert(
      JSON.parse(zipMember(archive, report).toString("utf8")),
    );
    if (reportEvidence.target !== target || reportEvidence.sha256 !== sha256) {
      throw new Error(`VSIX bytes don't match installed-host evidence for ${target}.`);
    }
    packages.push({ target, filename, bytes });
    evidenceEntries.push(reportEvidence);
  }
  return { packages, evidence: evidenceEntries };
}

/** Reads the exact source commit that the CI-produced assets must match. */
function sourceCommit(root: string): string {
  return execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
}

/** Seal only this run's verified producer bytes; publication authorization runs later. */
export function sealReleaseAssets(root: string, input: unknown): string {
  const context = CiProvenance.assert(input);
  if (context.event === "pull_request") {
    throw new Error("Sealed release assets require branch-produced candidates.");
  }
  const sourceSha = sourceCommit(root);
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
  const docs = ".release-artifacts/docs-candidate/docs.tar.gz";
  const { packages: vsixPackages, evidence: vsixEvidence } = collectVsixCandidates(
    context,
    sourceSha,
    editorZip,
    temporary.path,
  );
  const zedZip = downloadCiArtifact(context, sourceSha, "zed-candidates", temporary.path);
  const zed = `cssdoc-zed-${versions.version}.tar.gz`;
  assertArtifactZip(zedZip, [zed]);
  const payloads = [
    ...npm.artifacts.map((asset) => ({
      kind: "npm" as const,
      filename: asset.filename,
      bytes: readFileSync(join(packages.directory, asset.filename)),
    })),
    ...vsixPackages.map(({ filename, bytes }) => ({
      kind: "vsix" as const,
      filename,
      bytes,
    })),
    { kind: "zed" as const, filename: zed, bytes: zipMember(zedZip, zed) },
    { kind: "docs" as const, filename: "docs.tar.gz", bytes: zipMember(editorZip, docs) },
    {
      kind: "notes" as const,
      filename: "release-notes.md",
      bytes: Buffer.from(readRootReleaseNotes(root, versions.version)),
    },
  ];
  const manifest = ReleaseAssets.assert({
    schemaVersion: 2,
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
    vsix: vsixEvidence,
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
