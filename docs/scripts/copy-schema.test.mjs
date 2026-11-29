import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  copyFileSync: vi.fn(),
  mkdirSync: vi.fn(),
}));

test("publishes the shipped config schema to the docs public directory", async () => {
  await import("./copy-schema.mts");
  const source = fileURLToPath(
    new URL("../../packages/config/cssdoc.schema.json", import.meta.url),
  );
  const directory = fileURLToPath(new URL("../public/", import.meta.url));
  expect(mkdirSync).toHaveBeenCalledWith(directory, { recursive: true });
  expect(copyFileSync).toHaveBeenCalledWith(source, `${directory}cssdoc.schema.json`);
  expect(JSON.parse(readFileSync(source, "utf8"))).toHaveProperty("$schema");
});
