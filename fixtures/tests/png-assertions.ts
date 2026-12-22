import { expect } from "vite-plus/test";

export function expectPngDimensions(png: Buffer, width: number, height?: number): void {
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  expect(png.readUInt32BE(16)).toBe(width);

  if (height !== undefined) expect(png.readUInt32BE(20)).toBe(height);
}
