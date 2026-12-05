import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  writeFileSync: vi.fn(),
}));

test("renders both social cards as 1200-pixel PNGs", async () => {
  await import("../../scripts/gen-og.mts");

  expect(writeFileSync).toHaveBeenCalledTimes(2);

  for (const [index, name] of ["og", "og-light"].entries()) {
    const [path, png] = writeFileSync.mock.calls[index];

    expect(path).toBe(fileURLToPath(new URL(`../../public/${name}.png`, import.meta.url)));
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(png.readUInt32BE(16)).toBe(1200);
  }
});
