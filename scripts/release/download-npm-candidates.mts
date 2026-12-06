import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempDisposableSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { artifactBufferLimit, downloadCiArtifact } from "./ci-artifact.mts";
import { assertSuccessfulCandidateCI, CiProvenance } from "./ci-provenance.mts";
import { assertCandidatePaths, CandidateSet, readNpmCandidates } from "./npm-candidates.mts";

/** Bounded download/extraction buffer; npm candidates are far below this limit. */
const maxBuffer = artifactBufferLimit;

/** Reject every ZIP path except the exact pointer and manifest-named archives. */
function assertZipInventory(zip: string, manifest: typeof CandidateSet.infer): void {
  assertCandidatePaths(manifest);
  const files = [
    "candidates.json",
    ...manifest.artifacts.map((artifact) => `${manifest.directory}/${artifact.filename}`),
  ];
  const allowed = new Set([...files, `${manifest.directory}/`]);
  const entries = execFileSync("unzip", ["-Z1", zip], { encoding: "utf8", maxBuffer })
    .trimEnd()
    .split("\n");
  if (
    new Set(entries).size !== entries.length ||
    entries.some((name) => !allowed.has(name)) ||
    files.some((name) => !entries.includes(name))
  ) {
    throw new Error("Unexpected, missing, or duplicate npm ZIP members.");
  }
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

/** Download authoritative CI bytes; caller owns removal after publication finishes. */
export function downloadVerifiedNpmCandidates(
  root: string,
  input: unknown,
  sourceSha: string,
): ReturnType<typeof mkdtempDisposableSync> & ReturnType<typeof readNpmCandidates> {
  const context = CiProvenance.assert(input);
  assertSuccessfulCandidateCI(context, sourceSha);
  const temporary = mkdtempDisposableSync(join(tmpdir(), "cssdoc-publish-candidates-"));
  try {
    const zip = downloadCiArtifact(context, sourceSha, "npm-candidates", temporary.path);
    const downloaded = materializeNpmCandidates(zip, temporary.path);
    if (
      downloaded.dirty ||
      downloaded.sourceSha !== sourceSha ||
      !isDeepStrictEqual(downloaded.ci, context)
    ) {
      throw new Error("Downloaded candidates lack matching clean CI provenance.");
    }
    const candidates = readNpmCandidates(root, temporary.path);
    return { ...temporary, ...candidates };
  } catch (error) {
    temporary.remove();
    throw error;
  }
}
