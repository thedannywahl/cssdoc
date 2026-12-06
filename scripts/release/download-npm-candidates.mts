import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempDisposableSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { type } from "arktype";

import { assertSuccessfulCandidateCI, CiProvenance } from "./ci-provenance.mts";
import { assertCandidatePaths, CandidateSet, readNpmCandidates } from "./npm-candidates.mts";

/** Actions artifact metadata bound to the already-verified workflow run. */
const ArtifactPages = type({
  artifacts: [
    {
      id: "number.safe > 0",
      name: "string",
      expired: "boolean",
      digest: "string",
      workflow_run: { id: "number.safe > 0", head_sha: "string", head_branch: "string" },
    },
    "[]",
  ],
}).array();
/** Bounded download/extraction buffer; npm candidates are far below this limit. */
const maxBuffer = 100 * 1024 * 1024;

/** Select exactly one nonexpired artifact from the successful run attempt. */
function artifactFor(context: typeof CiProvenance.infer, sourceSha: string) {
  const endpoint = `repos/${context.repository}/actions/runs/${context.runId}/artifacts?per_page=100`;
  const pages = ArtifactPages.assert(
    JSON.parse(
      execFileSync("gh", ["api", endpoint, "--paginate", "--slurp"], { encoding: "utf8" }),
    ),
  );
  const artifacts = pages
    .flatMap((page) => page.artifacts)
    .filter((artifact) => artifact.name === `npm-candidates-${context.runAttempt}`);
  if (artifacts.length !== 1) throw new Error("Missing or duplicate run-attempt npm artifact.");
  const artifact = artifacts[0];
  if (
    artifact.expired ||
    artifact.workflow_run.id !== context.runId ||
    artifact.workflow_run.head_sha !== sourceSha ||
    artifact.workflow_run.head_branch !== context.branch
  ) {
    throw new Error("Npm artifact is expired or belongs to a different CI source.");
  }
  return artifact;
}

/** Verify the server digest before reading any candidate metadata from the downloaded ZIP. */
function downloadZip(
  context: typeof CiProvenance.infer,
  artifact: ReturnType<typeof artifactFor>,
  directory: string,
): string {
  const zip = execFileSync(
    "gh",
    ["api", `repos/${context.repository}/actions/artifacts/${artifact.id}/zip`],
    { maxBuffer },
  );
  if (`sha256:${createHash("sha256").update(zip).digest("hex")}` !== artifact.digest) {
    throw new Error("Downloaded npm artifact doesn't match its Actions digest.");
  }
  const path = join(directory, "artifact.zip");
  writeFileSync(path, zip, { flag: "wx" });
  return path;
}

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
function materializeCandidates(zip: string, output: string): typeof CandidateSet.infer {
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
  const artifact = artifactFor(context, sourceSha);
  const temporary = mkdtempDisposableSync(join(tmpdir(), "cssdoc-publish-candidates-"));
  try {
    const zip = downloadZip(context, artifact, temporary.path);
    const downloaded = materializeCandidates(zip, temporary.path);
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
