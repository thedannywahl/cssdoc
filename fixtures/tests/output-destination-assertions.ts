import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect } from "vite-plus/test";

export function expectObstructedDestination(
  outDir: string,
  build: (options: {
    css: string;
    sourceKey: string;
    outDir: string;
    destinations: Record<string, string>;
  }) => unknown,
): void {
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
