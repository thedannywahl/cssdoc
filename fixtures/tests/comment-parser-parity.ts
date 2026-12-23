import { expect } from "vite-plus/test";

export function expectCommentParserParity(
  full: {
    blocks: readonly unknown[];
    prose: ReadonlyArray<{ span: unknown; mode: string }>;
  },
  lite: {
    blocks: readonly unknown[];
    prose: ReadonlyArray<{ span: unknown; mode: string }>;
  },
): void {
  expect(full.blocks).toEqual(lite.blocks);
  expect(full.prose.map((body) => body.span)).toEqual(lite.prose.map((body) => body.span));
  expect(lite.prose.every((body) => body.mode === "plain")).toBe(true);
}
