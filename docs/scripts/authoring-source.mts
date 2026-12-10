import { cpSync, existsSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Seeds a new preview without overwriting existing authoring work or copying generated APIs. */
export function startDocsPreview(root: string): void {
  const docs = join(root, "docs");
  const preview = join(docs, "next");
  if (existsSync(preview)) {
    throw new Error("docs/next already exists; no preview work was replaced");
  }
  const stable = join(docs, "stable");
  if (!existsSync(stable)) throw new Error("Missing stable authoring sources in docs/stable");
  const staging = mkdtempSync(join(docs, ".snapshot-"));
  try {
    const replacement = join(staging, "next");
    cpSync(stable, replacement, {
      recursive: true,
      filter: (source) => source !== join(stable, "api/packages"),
    });
    renameSync(replacement, preview);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

/** Promotes reusable preview sources and rolls them back if the release registry cannot commit. */
export function promoteDocsAuthoring(root: string, commit: () => void): void {
  const docs = join(root, "docs");
  const preview = join(docs, "next");
  if (!existsSync(preview)) {
    commit();
    return;
  }
  const stable = join(docs, "stable");
  const staging = mkdtempSync(join(docs, ".promotion-"));
  const previous = join(staging, "stable");
  let promoted = false;
  let completed = false;
  try {
    if (existsSync(stable)) renameSync(stable, previous);
    try {
      renameSync(preview, stable);
      promoted = true;
      commit();
      completed = true;
    } catch (error) {
      try {
        restoreAuthoring(stable, preview, previous, promoted);
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          `Documentation source rollback failed; recovery sources remain in ${staging} and ${stable}`,
          { cause: rollbackError },
        );
      }
      completed = true;
      throw error;
    }
  } finally {
    if (completed || !existsSync(previous)) rmSync(staging, { recursive: true, force: true });
  }
}

/** Restores both source locations after an interrupted promotion. */
function restoreAuthoring(
  stable: string,
  preview: string,
  previous: string,
  promoted: boolean,
): void {
  if (promoted) renameSync(stable, preview);
  if (existsSync(previous)) renameSync(previous, stable);
}

if (import.meta.main) {
  startDocsPreview(fileURLToPath(new URL("../../", import.meta.url)));
}
