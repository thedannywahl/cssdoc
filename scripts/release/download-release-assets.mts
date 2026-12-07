import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempDisposableSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { assertReleaseBranchVersion, ReleaseBranch } from "../release-branch.mts";
import { artifactBufferLimit, assertArtifactZip, downloadCiArtifact } from "./ci-artifact.mts";
import { assertSuccessfulCandidateCI, CiProvenance } from "./ci-provenance.mts";
import { readReleaseAssets, ReleaseAssets, releaseAssetFiles } from "./release-assets.mts";

/** Reauthorize successful release-branch CI on every consumption or retry. */
export function downloadVerifiedReleaseAssets(
  root: string,
  input: unknown,
  sourceSha: string,
  purpose: "release" | "docs" = "release",
): ReturnType<typeof mkdtempDisposableSync> & ReturnType<typeof readReleaseAssets> {
  const context = CiProvenance.assert(input);
  assertSuccessfulCandidateCI(
    context,
    sourceSha,
    purpose === "docs" ? context.branch : ReleaseBranch.assert(context.branch),
  );
  const temporary = mkdtempDisposableSync(join(tmpdir(), "cssdoc-release-assets-"));
  try {
    const zip = downloadCiArtifact(context, sourceSha, "release-assets", temporary.path);
    const pointer = execFileSync("unzip", ["-p", zip, "release-manifest.json"], {
      maxBuffer: artifactBufferLimit,
    });
    const manifest = ReleaseAssets.assert(JSON.parse(pointer.toString("utf8")));
    if (manifest.sourceSha !== sourceSha || !isDeepStrictEqual(manifest.ci, context)) {
      throw new Error("Sealed assets lack matching authorized CI identity.");
    }
    if (context.branch !== "main") {
      assertReleaseBranchVersion(context.branch, manifest.version);
    }
    const files = [
      ...releaseAssetFiles(manifest).map(({ filename }) => filename),
      "release-manifest.json",
    ];
    assertArtifactZip(zip, files);
    const directory = join(temporary.path, "assets");
    mkdirSync(directory);
    for (const file of files) {
      writeFileSync(
        join(directory, file),
        execFileSync("unzip", ["-p", zip, file], {
          maxBuffer: artifactBufferLimit,
        }),
        { flag: "wx" },
      );
    }
    return { ...temporary, ...readReleaseAssets(root, directory) };
  } catch (error) {
    temporary.remove();
    throw error;
  }
}
