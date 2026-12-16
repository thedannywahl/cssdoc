/**
 * Copy the immutable 1.0 model schema into the provider package for offline validation.
 *
 * @module
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Synchronizes the immutable schema without depending on generated docs output. */
export function syncLegacyModelSchema(root: string, check: boolean): void {
  const source = join(root, "docs/releases/1.0.0/snapshot/model.schema.json");
  const target = join(root, "packages/config/src/generated/model-1.0.schema.json");
  const snapshot = readFileSync(source, "utf8");
  const releaseId = '"$id": "https://cssdoc.dev/schemas/1.0/model.schema.json"';
  if (!snapshot.includes(releaseId)) {
    throw new Error("The frozen 1.0 release schema has an unexpected schema ID.");
  }
  const text = snapshot.replace(
    releaseId,
    '"$id": "https://cssdoc.dev/schemas/1.0.0/model.schema.json"',
  );
  if (check) {
    if (readFileSync(target, "utf8") !== text) {
      throw new Error("The frozen provider model schema differs from the published 1.0 schema.");
    }
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
}

if (import.meta.main) {
  syncLegacyModelSchema(
    fileURLToPath(new URL("../..", import.meta.url)),
    process.argv.includes("--check"),
  );
}
