import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { type } from "arktype";

import type { CiProvenance } from "./ci-provenance.mts";
import type { VsixTarget } from "./vsix-targets.mts";

/** Artifact families produced by the read-only CI workflow. */
type ArtifactPrefix =
  | "npm-candidates"
  | "editor-docs-candidates"
  | `vsix-${VsixTarget}`
  | "zed-candidates"
  | "version-candidate"
  | "release-assets";

/** Server-owned artifact identity, not authorization supplied by the archive. */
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

/** Bound artifact downloads and individual member reads. */
export const artifactBufferLimit: number = 100 * 1024 * 1024;

/** Accept only the required files and their optional parent directory entries. */
export function assertArtifactZip(zip: string, files: string[]): void {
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
    throw new Error("Unexpected, missing, or duplicate artifact ZIP members.");
  }
}

/** Caller authorizes the producer; transport verifies its exact source, attempt, and bytes. */
export function downloadCiArtifact(
  context: Pick<typeof CiProvenance.infer, "repository" | "runId" | "runAttempt" | "branch">,
  sourceSha: string,
  prefix: ArtifactPrefix,
  directory: string,
): string {
  const pages = ArtifactPages.assert(
    JSON.parse(
      execFileSync(
        "gh",
        [
          "api",
          `repos/${context.repository}/actions/runs/${context.runId}/artifacts?per_page=100`,
          "--paginate",
          "--slurp",
        ],
        { encoding: "utf8" },
      ),
    ),
  );
  const artifacts = pages
    .flatMap((page) => page.artifacts)
    .filter((artifact) => artifact.name === `${prefix}-${context.runAttempt}`);
  const label = prefix === "npm-candidates" ? "npm" : prefix;
  if (artifacts.length !== 1) {
    throw new Error(`Missing or duplicate run-attempt ${label} artifact.`);
  }
  const artifact = artifacts[0];
  if (
    artifact.expired ||
    artifact.workflow_run.id !== context.runId ||
    artifact.workflow_run.head_sha !== sourceSha ||
    artifact.workflow_run.head_branch !== context.branch
  ) {
    throw new Error(`${label} artifact is expired or belongs to a different CI source.`);
  }
  const zip = execFileSync(
    "gh",
    ["api", `repos/${context.repository}/actions/artifacts/${artifact.id}/zip`],
    { maxBuffer: artifactBufferLimit },
  );
  if (`sha256:${createHash("sha256").update(zip).digest("hex")}` !== artifact.digest) {
    throw new Error(`Downloaded ${label} artifact doesn't match its Actions digest.`);
  }
  const path = join(directory, `${prefix}.zip`);
  writeFileSync(path, zip, { flag: "wx" });
  return path;
}
