import { expect } from "vite-plus/test";

function expectPngDimensions(png: Buffer, width: number, height?: number): void {
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  expect(png.readUInt32BE(16)).toBe(width);

  if (height !== undefined) expect(png.readUInt32BE(20)).toBe(height);
}

function expectGeneratedPngs(
  calls: ReadonlyArray<readonly unknown[]>,
  paths: readonly string[],
  width: number,
  height?: number,
): void {
  expect(calls).toHaveLength(paths.length);

  for (const [index, path] of paths.entries()) {
    const call = calls[index];
    if (call === undefined) throw new Error(`Missing generated PNG write for ${path}`);

    const [actualPath, png] = call;

    expect(actualPath).toBe(path);

    if (!Buffer.isBuffer(png)) throw new TypeError(`Expected a PNG buffer for ${path}`);
    expectPngDimensions(png, width, height);
  }
}

export async function expectGeneratedPngsAfter(
  generate: () => Promise<unknown>,
  getCalls: () => ReadonlyArray<readonly unknown[]>,
  paths: readonly string[],
  width: number,
  height?: number,
): Promise<void> {
  await generate();
  expectGeneratedPngs(getCalls(), paths, width, height);
}
