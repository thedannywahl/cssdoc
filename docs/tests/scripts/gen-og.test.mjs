import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

import { expectGeneratedPngsAfter } from "../../../fixtures/tests/png-assertions.ts";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  writeFileSync: vi.fn(),
}));

test("renders both social cards as 1200-pixel PNGs", async () => {
  expect.hasAssertions();

  await expectGeneratedPngsAfter(
    () => import("../../scripts/gen-og.mts"),
    () => writeFileSync.mock.calls,
    ["og", "og-light"].map((name) =>
      fileURLToPath(new URL(`../../public/${name}.png`, import.meta.url)),
    ),
    1200,
  );
});
