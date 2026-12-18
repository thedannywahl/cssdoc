import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { syncLegacyModelSchema } from "./sync-legacy-model-schema.mts";

test("syncs the provider schema from the tracked release snapshot without generated docs", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-legacy-schema-"));
  const source = join(root, "docs/releases/1.0.0/snapshot/model.schema.json");
  const target = join(root, "packages/config/src/generated/model-1.0.schema.json");
  const snapshot = fileURLToPath(
    new URL("../../docs/releases/1.0.0/snapshot/model.schema.json", import.meta.url),
  );
  const expected = fileURLToPath(
    new URL("../../packages/config/src/generated/model-1.0.schema.json", import.meta.url),
  );
  try {
    mkdirSync(dirname(source), { recursive: true });
    writeFileSync(source, readFileSync(snapshot));
    syncLegacyModelSchema(root, false);

    expect(readFileSync(target, "utf8")).toBe(readFileSync(expected, "utf8"));
    expect(() => syncLegacyModelSchema(root, true)).not.toThrow();

    writeFileSync(target, "{}");

    expect(() => syncLegacyModelSchema(root, true)).toThrow("differs");

    writeFileSync(source, "{}");

    expect(() => syncLegacyModelSchema(root, false)).toThrow("unexpected schema ID");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
