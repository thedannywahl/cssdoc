import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { env } from "node:process";
import { parseArgs } from "node:util";

import { CandidateRequest, requestedCiProvenance } from "./ci-provenance.mts";
import { downloadVerifiedReleaseAssets } from "./download-release-assets.mts";

/** Retain exact verified files for attachment or deployment without a build, test, or repack. */
export function consumeReleaseAssets(
  root: string,
  input: unknown,
  purpose: "release" | "docs",
): string {
  const request = CandidateRequest.assert(input);
  using assets = downloadVerifiedReleaseAssets(
    root,
    requestedCiProvenance(request),
    request.CSSDOC_RELEASE_SHA,
    purpose,
  );
  const parent = join(root, ".release-artifacts");
  mkdirSync(parent, { recursive: true });
  if (!lstatSync(parent).isDirectory()) throw new Error("Unsafe consumer artifact directory.");
  const output = join(parent, "verified");
  mkdirSync(output);
  for (const filename of [
    ...assets.manifest.artifacts.map((artifact) => artifact.filename),
    "release-manifest.json",
  ]) {
    writeFileSync(join(output, filename), readFileSync(join(assets.directory, filename)), {
      flag: "wx",
    });
  }
  return output;
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { docs: { type: "boolean" } } });
  consumeReleaseAssets(process.cwd(), env, values.docs ? "docs" : "release");
}
