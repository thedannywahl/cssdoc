import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect } from "vite-plus/test";

import { withTemporaryDirectory } from "./temporary-directories.ts";

type BuildOutput = (options: {
  css: string;
  sourceKey: string;
  outDir: string;
  destinations: Record<string, string>;
}) => unknown;

export function expectObstructedDestination(outDir: string, build: BuildOutput): void {
  writeFileSync(join(outDir, "forms"), "keep");

  expect(() =>
    build({
      css: "/** @component alpha */ .alpha {}\n/** @component button */ .button {}",
      sourceKey: "fixture.css",
      outDir,
      destinations: { button: "forms/button" },
    }),
  ).toThrow(/not a directory/u);
}

export function expectDuplicateDestinations(outDir: string, build: BuildOutput): void {
  expect(() =>
    build({
      css: "/** @component first */ .first {}\n/** @component second */ .second {}",
      sourceKey: "fixture.css",
      outDir,
      destinations: { first: "shared", second: "shared" },
    }),
  ).toThrow(/output destination collision/u);
}

function rejectUnsafeManifest(
  outDir: string,
  outputName: string,
  manifestName: string,
  pages: string[],
  build: () => unknown,
): string {
  writeFileSync(join(outDir, outputName), "keep");
  writeFileSync(join(outDir, manifestName), JSON.stringify({ version: 1, pages }));

  expect(build).toThrow(/Invalid CSS page manifest/u);

  return readFileSync(join(outDir, outputName), "utf8");
}

export function expectUnsafeManifestRejection(
  outputName: string,
  manifestName: string,
  pages: string[],
  build: (outDir: string) => unknown,
): void {
  withTemporaryDirectory("cssdoc-unsafe-output-manifest-", (outDir) => {
    expect(rejectUnsafeManifest(outDir, outputName, manifestName, pages, () => build(outDir))).toBe(
      "keep",
    );
  });
}
