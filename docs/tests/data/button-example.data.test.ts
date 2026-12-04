import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildCssApi } from "@cssdoc/markdown";
import { expect, test } from "vite-plus/test";

import loader, { renderButtonExample } from "../../.vitepress/data/button-example.data.ts";
import { renderCodeBlock } from "../../.vitepress/data/render-code-block.ts";

test("the button preview highlights emitted Markdown with line breaks", async () => {
  const source = fileURLToPath(new URL("../../../examples/button/button.css", import.meta.url));
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-button-preview-"));
  try {
    buildCssApi({ css: readFileSync(source, "utf8"), sourceKey: "button.css", outDir });
    const markdown = readFileSync(join(outDir, "button.md"), "utf8");

    const highlighted = await loader.load();
    const highlightedLineCount = highlighted.match(/<span class="line">/gu)?.length ?? 0;

    expect(highlightedLineCount).toBeGreaterThan(1);
    expect(highlighted).toContain('class="language-markdown"');
    expect(highlighted).toContain("# button");
    expect(highlighted).toContain("Triggers an action.");
    expect(highlighted).toContain("--button-radius");
    expect(markdown).toContain("Triggers an action.");
    expect(markdown).toContain("--button-radius");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renderCodeBlock handles arbitrary languages and source fences", async () => {
  const source = "First line.\n```\nLast line.";
  const highlighted = await renderCodeBlock(source, "markdown");

  expect(highlighted).toContain('class="language-markdown"');
  expect(highlighted.match(/<span class="line">/gu)).toHaveLength(3);
  expect(highlighted).toContain("Last line.");
});

test("the button preview rejects scenarios without exactly one component", () => {
  expect(() => renderButtonExample(".undocumented {}")).toThrow(
    "The button example must contain one record.",
  );
  expect(() => renderButtonExample("/** @component a */ .a {} /** @component b */ .b {}")).toThrow(
    "The button example must contain one record.",
  );
});
