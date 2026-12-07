import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";

import { getPackagesSync } from "@manypkg/get-packages";
import { type } from "arktype";

import type { CiProvenance } from "./ci-provenance.mts";
import { candidateCiProvenance, ciProvenanceDefinition } from "./ci-provenance.mts";
import { CandidateManifest, validatePackedManifest } from "./packed-manifest.mts";

/** Immutable package bytes and the checkout that produced them, not CI success evidence. */
const baseCandidateSetDefinition = {
  schemaVersion: "1",
  sourceSha: "string.hex == 40",
  dirty: "boolean",
  node: "string",
  platform: "string",
  architecture: "string",
  directory: "string",
  artifacts: [
    {
      name: "string",
      version: "string.semver",
      filename: "string",
      size: "number.integer > 0",
      sha256: "string.hex == 64",
    },
    "[]",
  ],
} as const;
/** Keep the imported schema definition explicit for isolated declaration generation. */
const candidateSetDefinition: typeof baseCandidateSetDefinition & {
  readonly "ci?": typeof ciProvenanceDefinition;
} = { ...baseCandidateSetDefinition, "ci?": ciProvenanceDefinition };
/** Candidate record consumed unchanged by package checks, smoke, and publication. */
export const CandidateSet: type.instantiate<typeof candidateSetDefinition> =
  type(candidateSetDefinition);

/** Exact public package identity and source directory. */
interface PublicPackage {
  directory: string;
  name: string;
  version: string;
}

/** Run a subprocess without shell interpolation or losing its failure. */
function execute(root: string, command: string, args: string[]): string {
  return execFileSync(command, args, { cwd: root, encoding: "utf8" });
}

/** Find the complete synchronized public npm package set. */
function publicPackages(root: string): PublicPackage[] {
  const { version } = type({ version: "string.semver" }).assert(
    JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
  );
  const packages = getPackagesSync(root)
    .packages.filter((pkg) => !pkg.packageJson.private)
    .map((pkg) => {
      const manifest = CandidateManifest.assert(pkg.packageJson);
      if (!manifest.name.startsWith("@cssdoc/") || manifest.version !== version) {
        throw new Error(`Unexpected public package ${manifest.name}@${manifest.version}`);
      }
      return { directory: pkg.dir, name: manifest.name, version: manifest.version };
    });
  if (packages.length === 0) throw new Error("No public npm candidates.");
  return packages;
}

/** Deterministic basename without repository-relative paths. */
function archiveName(pkg: { name: string; version: string }): string {
  return `${pkg.name.slice(1).replaceAll("/", "-")}-${pkg.version}.tgz`;
}

/** Bind candidates to a commit and distinguish dirty local validation inputs. */
function sourceState(root: string): { sourceSha: string; dirty: boolean } {
  return {
    sourceSha: execute(root, "git", ["rev-parse", "--verify", "HEAD^{commit}"]).trim(),
    dirty:
      execute(root, "git", [
        "status",
        "--porcelain",
        "--untracked-files=all",
        "--",
        ".",
        ":(exclude).release-artifacts",
      ]).length > 0,
  };
}

/** Keep the output tree inside real repository-owned directories, not symlink targets. */
function artifactRoot(root: string, create: boolean): string {
  const paths = [join(root, ".release-artifacts"), join(root, ".release-artifacts/npm")];
  for (const path of paths) {
    if (create) mkdirSync(path, { recursive: true });
    if (!lstatSync(path).isDirectory()) {
      throw new Error(`Unsafe artifact output directory: ${path}`);
    }
  }
  return paths[1];
}

/** Prevent unpacking traversal, duplicate members, or archive links. */
export function assertSafeNpmArchive(root: string, archive: string): void {
  const names = execute(root, "tar", ["-tzf", archive]).trimEnd().split("\n");
  const unique = new Set(names);
  if (
    unique.size !== names.length ||
    names.some((name) => !name.startsWith("package/") || name.split("/").includes(".."))
  ) {
    throw new Error(`Unsafe or duplicate npm archive members: ${archive}`);
  }
  const entries = execute(root, "tar", ["-tvzf", archive]).trimEnd().split("\n");
  if (entries.some((entry) => !["-", "d"].includes(entry[0]))) {
    throw new Error(`Npm archive contains a link or special file: ${archive}`);
  }
}

/** Inspect the exact archive that validators and consumers will install. */
function inspectArchive(
  root: string,
  tarball: string,
  pkg: { name: string; version: string },
  versions: ReadonlyMap<string, string>,
): void {
  assertSafeNpmArchive(root, tarball);
  validatePackedManifest(
    JSON.parse(execute(root, "tar", ["-xOf", tarball, "package/package.json"])),
    pkg,
    versions,
  );
}

/** Pack once into a new immutable run directory; publish the pointer only after all checks pass. */
export function packNpmCandidates(root: string, ci?: typeof CiProvenance.infer): void {
  const packages = publicPackages(root);
  const { sourceSha, dirty } = sourceState(root);
  const output = artifactRoot(root, true);
  const directory = mkdtempSync(join(output, "pack-"));
  const versions = new Map(packages.map((pkg) => [pkg.name, pkg.version]));
  try {
    const artifacts = packages.map((pkg) => {
      const filename = archiveName(pkg);
      const tarball = join(directory, filename);
      execute(pkg.directory, "vp", ["pm", "pack", "--out", tarball]);
      inspectArchive(root, tarball, pkg, versions);
      const bytes = readFileSync(tarball);
      return {
        name: pkg.name,
        version: pkg.version,
        filename,
        size: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    });
    const manifest = CandidateSet.assert({
      schemaVersion: 1,
      sourceSha,
      dirty,
      directory: basename(directory),
      node: process.version,
      platform: process.platform,
      architecture: process.arch,
      ...(ci ? { ci } : {}),
      artifacts,
    });
    const pointer = join(directory, "candidates.json");
    writeFileSync(pointer, `${JSON.stringify(manifest, null, 2)}\n`);
    renameSync(pointer, join(output, "candidates.json"));
  } catch (error) {
    rmSync(directory, { recursive: true, force: true });
    throw error;
  }
}

/** Read only a regular candidate pointer, never a symlink target. */
function readCandidateManifest(output: string): typeof CandidateSet.infer {
  if (!lstatSync(output).isDirectory()) {
    throw new Error("Candidate output is not a real directory.");
  }
  const pointer = join(output, "candidates.json");
  if (!lstatSync(pointer).isFile()) throw new Error("Candidate pointer is not a regular file.");
  return CandidateSet.assert(JSON.parse(readFileSync(pointer, "utf8")));
}

/** Resolve a commit-bound directory without escaping the artifact tree. */
function candidateDirectory(
  root: string,
  output: string,
  manifest: typeof CandidateSet.infer,
): string {
  const { sourceSha, dirty } = sourceState(root);
  if (manifest.sourceSha !== sourceSha) {
    throw new Error("Npm candidates belong to a different commit.");
  }
  if (manifest.dirty !== dirty) throw new Error("Source changed after candidate packing.");
  assertCandidatePaths(manifest);
  const directory = join(output, manifest.directory);
  if (!lstatSync(directory).isDirectory()) {
    throw new Error("Npm candidate directory is not a real directory.");
  }
  return directory;
}

/** Require simple path segments before reading or materializing candidate archives. */
export function assertCandidatePaths(manifest: typeof CandidateSet.infer): void {
  if (
    basename(manifest.directory) !== manifest.directory ||
    manifest.directory.includes("\\") ||
    !manifest.directory.startsWith("pack-")
  ) {
    throw new Error("Unsafe npm candidate directory.");
  }
  for (const artifact of manifest.artifacts) {
    if (basename(artifact.filename) !== artifact.filename || artifact.filename.includes("\\")) {
      throw new Error("Unsafe npm archive filename.");
    }
  }
}

/** Check one archive's identity, filesystem type, byte integrity, and package metadata. */
function verifyCandidateArchive(
  root: string,
  directory: string,
  artifact: (typeof CandidateSet.infer)["artifacts"][number],
  versions: ReadonlyMap<string, string>,
): void {
  if (
    versions.get(artifact.name) !== artifact.version ||
    archiveName(artifact) !== artifact.filename
  ) {
    throw new Error(`Unexpected npm candidate ${artifact.name}`);
  }
  const archive = join(directory, artifact.filename);
  if (!lstatSync(archive).isFile()) throw new Error("Npm candidate is not a regular file.");
  const bytes = readFileSync(archive);
  if (
    bytes.length !== artifact.size ||
    createHash("sha256").update(bytes).digest("hex") !== artifact.sha256
  ) {
    throw new Error(`Npm candidate checksum mismatch: ${artifact.name}`);
  }
  inspectArchive(root, archive, artifact, versions);
}

/** Require the exact source, package set, safe paths, and unchanged package bytes. */
export function readNpmCandidates(
  root: string,
  output: string = artifactRoot(root, false),
): {
  manifest: typeof CandidateSet.infer;
  directory: string;
} {
  const manifest = readCandidateManifest(output);
  const directory = candidateDirectory(root, output, manifest);
  const packages = publicPackages(root);
  const versions = new Map(packages.map((pkg) => [pkg.name, pkg.version]));
  const names = new Set(manifest.artifacts.map((artifact) => artifact.name));
  if (names.size !== packages.length || manifest.artifacts.length !== packages.length) {
    throw new Error("Unexpected or duplicate npm candidate package set.");
  }
  for (const artifact of manifest.artifacts) {
    verifyCandidateArchive(root, directory, artifact, versions);
  }
  return { manifest, directory };
}

if (import.meta.main) packNpmCandidates(process.cwd(), candidateCiProvenance(process.cwd()));
