/**
 * Copy the immutable 1.0 model schema into the provider package for offline validation.
 *
 * @module
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Synchronizes the immutable schema without changing its published copy. */
function syncLegacyModelSchema(): void {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const source = join(root, "docs/public/schemas/1.0.0/model.schema.json");
  const target = join(root, "packages/config/src/generated/model-1.0.schema.json");
  const text = readFileSync(source, "utf8");
  if (process.argv.includes("--check")) {
    if (readFileSync(target, "utf8") !== text) {
      throw new Error("The frozen provider model schema differs from the published 1.0 schema.");
    }
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
}

syncLegacyModelSchema();
