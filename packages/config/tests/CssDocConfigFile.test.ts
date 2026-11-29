import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { CssDocConfigFile } from "../src/CssDocConfigFile.ts";

test("reports malformed JSON, missing extends packages, and circular config chains", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-errors-"));
  const path = join(dir, "cssdoc.json");
  try {
    writeFileSync(path, '{"rules":');
    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain("Invalid JSON at offset");

    writeFileSync(path, JSON.stringify({ extends: ["cssdoc-nonexistent-test-package"] }));
    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain("Cannot resolve extends");

    writeFileSync(path, JSON.stringify({ extends: ["./parent.json"] }));
    writeFileSync(join(dir, "parent.json"), JSON.stringify({ extends: ["./cssdoc.json"] }));
    const config = CssDocConfigFile.loadFile(path);
    expect(config.hasErrors).toBe(true);
    expect(config.getErrorSummary()).toContain("Circular extends reference");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resets inherited prose settings and ignores overrides outside their config directory", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-reset-"));
  try {
    writeFileSync(join(dir, "parent.json"), JSON.stringify({ prose: { mode: "plain" } }));
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        extends: ["./parent.json"],
        prose: null,
        overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }],
      }),
    );
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
    expect(config.hasErrors).toBe(false);
    expect(config.toConfiguration().proseModeFor("@part")).toBe("markdown");
    expect(config.ruleSeveritiesForFile(join(dir, "..", "outside.css"))).toEqual({});
    expect(config.ruleSeveritiesForFile(join(dir, "inside.css"))).toEqual({
      "missing-summary": "off",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
