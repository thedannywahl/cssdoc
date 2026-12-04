import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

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
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(png.readUInt32BE(16)).toBe(128);
    expect(png.readUInt32BE(20)).toBe(128);
  }
});
