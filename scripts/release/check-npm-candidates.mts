import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { type } from "arktype";

import { readNpmCandidates } from "./npm-candidates.mts";

/** ATTW's declaration presence is required independently of its resolution diagnostics. */
const TypeReport = type({ analysis: { types: "object | null" } });

/** Validate the verified archives themselves without building or packing replacements. */
export function checkNpmCandidates(root: string): void {
  const { manifest, directory } = readNpmCandidates(root);
  for (const artifact of manifest.artifacts) {
    const tarball = join(directory, artifact.filename);
    console.log(`Checking npm candidate: ${artifact.name}@${artifact.version}`);
    execFileSync("vp", ["exec", "publint", "--strict", tarball], { cwd: root, stdio: "inherit" });
    const report = TypeReport.assert(
      JSON.parse(
        execFileSync(
          "vp",
          [
            "exec",
            "attw",
            "--profile",
            "esm-only",
            "--no-definitely-typed",
            "--no-summary",
            "--format",
            "json",
            tarball,
          ],
          { cwd: root, encoding: "utf8" },
        ),
      ),
    );
    assert.ok(report.analysis.types !== null, `${artifact.name}: ATTW found no type declarations`);
  }
}

if (import.meta.main) checkNpmCandidates(process.cwd());
