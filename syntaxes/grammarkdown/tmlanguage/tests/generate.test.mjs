import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  writeFileSync: vi.fn(),
}));

test("generates the Grammarkdown TextMate grammar from the built package", async () => {
  await import("../scripts/generate.mts");
  const path = fileURLToPath(new URL("../grammarkdown.tmLanguage.json", import.meta.url));
  const [writtenPath, content] = writeFileSync.mock.calls[0];

  expect(writtenPath).toBe(path);
  expect(JSON.parse(content)).toEqual(JSON.parse(readFileSync(path, "utf8")));
});
