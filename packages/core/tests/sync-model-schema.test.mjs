import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { syncModelSchema } from "../../../scripts/sync-model-schema.mts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const target = "packages/core/src/generated/model-schema.ts";
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

test("generates the committed model schema byte-for-byte", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-model-schema-"));
  try {
    syncModelSchema(directory, version);

    expect(readFileSync(join(directory, target), "utf8")).toBe(
      readFileSync(join(root, target), "utf8"),
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("check mode reports drift and leaves generated files untouched", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-model-schema-check-"));
  try {
    syncModelSchema(directory, version);
    writeFileSync(join(directory, target), "outdated");

    expect(syncModelSchema(directory, version, true)).toBe(false);
    expect(readFileSync(join(directory, target), "utf8")).toBe("outdated");

    syncModelSchema(directory, version);

    expect(syncModelSchema(directory, version, true)).toBe(true);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
