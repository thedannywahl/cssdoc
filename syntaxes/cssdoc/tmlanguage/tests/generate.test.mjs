import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  writeFileSync: vi.fn(),
}));

test("generates both CSS TextMate injections from the built grammar", async () => {
  await import("../scripts/generate.mts");

  expect(writeFileSync).toHaveBeenCalledTimes(2);

  for (const [index, name] of [
    "cssdoc.injection.tmLanguage.json",
    "cssdoc.atrules.injection.tmLanguage.json",
  ].entries()) {
    const [path, content] = writeFileSync.mock.calls[index];

    expect(path).toBe(fileURLToPath(new URL(`../${name}`, import.meta.url)));
    expect(JSON.parse(content)).toEqual(JSON.parse(readFileSync(path, "utf8")));
  }
});
