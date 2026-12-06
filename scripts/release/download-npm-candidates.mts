import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { artifactBufferLimit, assertArtifactZip } from "./ci-artifact.mts";
import { downloadVerifiedReleaseAssets } from "./download-release-assets.mts";
import { assertCandidatePaths, CandidateSet } from "./npm-candidates.mts";

/** Bounded download/extraction buffer; npm candidates are far below this limit. */
const maxBuffer = artifactBufferLimit;

/** Reject every ZIP path except the exact pointer and manifest-named archives. */
function assertZipInventory(zip: string, manifest: typeof CandidateSet.infer): void {
  assertCandidatePaths(manifest);
  const files = [
    "candidates.json",
    ...manifest.artifacts.map((artifact) => `${manifest.directory}/${artifact.filename}`),
  ];
  assertArtifactZip(zip, files);
}

/** Copy specific ZIP members as regular files; never extract ZIP-provided paths or symlinks. */
export function materializeNpmCandidates(zip: string, output: string): typeof CandidateSet.infer {
  const bytes = execFileSync("unzip", ["-p", zip, "candidates.json"], { maxBuffer });
  const manifest = CandidateSet.assert(JSON.parse(bytes.toString("utf8")));
  assertZipInventory(zip, manifest);
  mkdirSync(join(output, manifest.directory));
  writeFileSync(join(output, "candidates.json"), bytes, { flag: "wx" });
  for (const artifact of manifest.artifacts) {
    const member = `${manifest.directory}/${artifact.filename}`;
    writeFileSync(
      join(output, member),
      execFileSync("unzip", ["-p", zip, member], {
        maxBuffer,
      }),
      { flag: "wx" },
    );
  }
  return manifest;
}

/** Preserve the npm consumer contract while requiring the complete verified release set. */
export function downloadVerifiedNpmCandidates(
  root: string,
  input: unknown,
  sourceSha: string,
): Omit<ReturnType<typeof downloadVerifiedReleaseAssets>, "manifest"> & {
  manifest: typeof CandidateSet.infer;
} {
  const assets = downloadVerifiedReleaseAssets(root, input, sourceSha);
  return { ...assets, manifest: assets.manifest.npm };
}
