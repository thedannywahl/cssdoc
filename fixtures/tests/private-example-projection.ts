import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PRIVATE_CHILD_EXAMPLE_CSS } from "./render-fixtures.ts";

export function privateExampleProjection(
  prefix: string,
  build: (options: {
    css: string;
    sourceKey: string;
    outDir: string;
    includePrivate?: boolean;
  }) => { pages: string[] },
): { publicPage: string; privatePage: string } {
  const outDir = mkdtempSync(join(tmpdir(), prefix));
  const options = { css: PRIVATE_CHILD_EXAMPLE_CSS, sourceKey: "fixture.css", outDir };
  try {
    const publicPage = readFileSync(build(options).pages[0], "utf8");
    const privatePage = readFileSync(build({ ...options, includePrivate: true }).pages[0], "utf8");
    return { publicPage, privatePage };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}
