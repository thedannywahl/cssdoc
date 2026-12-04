import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildCssApi } from "@cssdoc/markdown";
import { expect, test } from "vite-plus/test";

import loader from "../../.vitepress/data/button-example.data.ts";

test("the button preview matches the Markdown build output", () => {
  const source = fileURLToPath(new URL("../../../examples/button/button.css", import.meta.url));
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-button-preview-"));
  try {
    buildCssApi({ css: readFileSync(source, "utf8"), sourceKey: "button.css", outDir });
    const markdown = readFileSync(join(outDir, "button.md"), "utf8");

    expect(loader.load()).toBe(markdown);
    expect(markdown).toContain("Triggers an action.");
    expect(markdown).toContain("--button-radius");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
