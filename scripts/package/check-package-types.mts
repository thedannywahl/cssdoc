import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Temporary directory used to pack the published package. */
const directory = mkdtempSync(join(tmpdir(), "cssdoc-attw-"));
/** Package archive inspected by Are The Types Wrong. */
const tarball = join(directory, "package.tgz");
/** ATTW options shared between the human-readable and JSON reports. */
const args = ["exec", "attw", "--profile", "esm-only", "--no-definitely-typed", "--no-summary"];

/**
 * Validate that a value is a non-array object.
 *
 * @param value - Value to inspect.
 * @returns Whether the value is a string-keyed object.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

try {
  execFileSync("vp", ["pm", "pack", "--out", tarball], { stdio: "inherit" });
  execFileSync("vp", [...args, tarball], { stdio: "inherit" });
  const report: unknown = JSON.parse(
    execFileSync("vp", [...args, "--format", "json", tarball], { encoding: "utf8" }),
  );
  const hasTypeDeclarations =
    isRecord(report) && isRecord(report.analysis) ? Boolean(report.analysis.types) : false;
  if (!hasTypeDeclarations) {
    throw new Error("ATTW: package has no type declarations");
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
