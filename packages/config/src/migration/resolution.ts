import { lstatSync } from "node:fs";

import {
  migrationIssue,
  type CssDocConfigMigrationRange,
  type CssDocConfigMigrationReport,
} from "./report.ts";
import { hash, resolveProjectPath, type ProjectPath } from "./state-io.ts";

/** Explicit author input for moving one saved report entry. */
interface MoveResolution {
  movedFrom: string;
  resolvedIssueIds: readonly string[];
  issueRanges: Readonly<Record<string, CssDocConfigMigrationRange | null>>;
}

/** Confirms that the old name is still absent before persisting a remap. */
function assertMissing(path: ProjectPath): void {
  if (lstatSync(path.absolute, { throwIfNoEntry: false })) {
    throw new Error(`The previous migration path ${path.relative} still exists.`);
  }
}

/** Builds an explicit report remap without changing either source file. */
export function prepareMovedResolution(
  root: string,
  report: CssDocConfigMigrationReport,
  resolution: MoveResolution,
  destination: ProjectPath,
  content: string,
): { report: CssDocConfigMigrationReport; verify: () => void } {
  if (resolution.resolvedIssueIds.length > 0 || Object.keys(resolution.issueRanges).length > 0) {
    throw new TypeError("Record a file move separately from resolving migration issues.");
  }
  const previous = resolveProjectPath(root, resolution.movedFrom, true);
  assertMissing(previous);
  const file = report.files.find((entry) => entry.path === previous.relative);
  if (!file || !file.issues.some((issue) => issue.code === "file-missing")) {
    throw new Error(`No missing migration entry exists for ${previous.relative}.`);
  }
  if (report.files.some((entry) => entry.path === destination.relative)) {
    throw new Error(`The migration report already contains ${destination.relative}.`);
  }
  if (report.files.some((entry) => entry.structureIgnoreContext ?? entry.legacyStructureIgnore)) {
    throw new Error("Cannot remap a report containing structure-policy provenance.");
  }
  if (file.afterSha256 === hash("") || file.afterSha256 !== hash(content)) {
    throw new Error("The moved file does not match a known migrated fingerprint.");
  }
  const reason = `The migration entry was moved from ${previous.relative} to ${destination.relative}; review and resolve this move.`;
  const moved = {
    ...file,
    path: destination.relative,
    status: "needs-review" as const,
    issues: [
      ...file.issues.filter((issue) => issue.code !== "file-missing"),
      migrationIssue(destination.relative, "file-moved", reason),
    ],
  };
  return {
    report: { ...report, files: report.files.map((entry) => (entry === file ? moved : entry)) },
    verify: () => assertMissing(resolveProjectPath(root, previous.relative, true)),
  };
}
