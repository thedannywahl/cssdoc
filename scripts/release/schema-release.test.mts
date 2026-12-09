import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, test } from "vite-plus/test";

import { rootPackageVersion, schemaId } from "./schema-release.mts";

test("uses a stable release line or the shared prerelease schema", () => {
  expect(schemaId("1.2.3")).toBe("https://cssdoc.dev/schemas/1.2/cssdoc.schema.json");
  expect(schemaId("1.2.3-rc.1")).toBe("https://cssdoc.dev/schemas/next/cssdoc.schema.json");
  expect(() => schemaId("not-a-version")).toThrow("semver");
});

test("reads the root manifest version and rejects malformed manifests", () => {
  const root = resolve(".test-tmp", `schema-release-${randomUUID()}`);
  mkdirSync(root, { recursive: true });
  try {
    const manifest = join(root, "package.json");
    writeFileSync(manifest, JSON.stringify({ version: "1.2.3" }));

    expect(rootPackageVersion(root)).toBe("1.2.3");

    for (const value of [null, {}, { version: 123 }]) {
      writeFileSync(manifest, JSON.stringify(value));

      expect(() => rootPackageVersion(root)).toThrow("Missing root package version");
    }
    writeFileSync(manifest, "{");

    expect(() => rootPackageVersion(root)).toThrow(SyntaxError);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
