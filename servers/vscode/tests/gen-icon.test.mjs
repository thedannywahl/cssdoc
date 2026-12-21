import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

import { expectPngDimensions } from "../../../fixtures/tests/png-assertions.ts";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  writeFileSync: vi.fn(),
}));

test("renders both marketplace icons as 128-pixel PNGs", async () => {
  await import("../scripts/gen-icon.mts");

  expect(writeFileSync).toHaveBeenCalledTimes(2);

  for (const [index, name] of ["icon", "icon-dark"].entries()) {
    const [path, png] = writeFileSync.mock.calls[index];

    expect(path).toBe(fileURLToPath(new URL(`../${name}.png`, import.meta.url)));

    expectPngDimensions(png, 128, 128);
  }
});
