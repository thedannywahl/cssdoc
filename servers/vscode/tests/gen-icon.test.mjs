import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

import { expectGeneratedPngsAfter } from "../../../fixtures/tests/png-assertions.ts";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  writeFileSync: vi.fn(),
}));

test("renders both marketplace icons as 128-pixel PNGs", async () => {
  expect.hasAssertions();

  await expectGeneratedPngsAfter(
    () => import("../scripts/gen-icon.mts"),
    () => writeFileSync.mock.calls,
    ["icon", "icon-dark"].map((name) => fileURLToPath(new URL(`../${name}.png`, import.meta.url))),
    128,
    128,
  );
});
