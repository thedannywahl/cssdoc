import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { CssDocConfigFile } from "../src/CssDocConfigFile.ts";

test("loads a shared diamond ancestor once and keeps layer precedence", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-diamond-"));
  const base = join(root, "base.json");
  try {
    writeFileSync(base, '{"configVersion": 1, "sources": ["base.css"]}');
    writeFileSync(
      join(root, "left.json"),
      '{"configVersion": 1, "extends": ["./base.json"], "sources": ["left.css"]}',
    );
    writeFileSync(join(root, "right.json"), '{"configVersion": 1, "extends": ["./base.json"]}');
    writeFileSync(
      join(root, "cssdoc.json"),
      '{"configVersion": 1, "extends": ["./left.json", "./right.json"]}',
    );
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(config.hasErrors).toBe(false);
    expect(config.sources).toEqual(["left.css"]);
    expect(config.extendsFiles[0].extendsFiles[0]).toBe(config.extendsFiles[1].extendsFiles[0]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reports a shared invalid ancestor once without hiding cycle diagnostics", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-diamond-"));
  try {
    writeFileSync(join(root, "base.json"), '{"configVersion": 1, "sources": [5]}');
    writeFileSync(join(root, "left.json"), '{"configVersion": 1, "extends": ["./base.json"]}');
    writeFileSync(join(root, "right.json"), '{"configVersion": 1, "extends": ["./base.json"]}');
    const configPath = join(root, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "extends": ["./left.json", "./right.json"]}');
    const config = CssDocConfigFile.loadFile(configPath);

    expect(config.hasErrors).toBe(true);
    expect(config.getErrorSummary().split("\n")).toHaveLength(1);
    expect(config.getErrorSummary()).toContain("base.json");
    expect(config.extendsFiles[0].extendsFiles[0]).toBe(config.extendsFiles[1].extendsFiles[0]);

    writeFileSync(join(root, "base.json"), '{"configVersion": 1, "extends": ["./cssdoc.json"]}');
    const cycle = CssDocConfigFile.loadFile(configPath);

    expect(cycle.hasErrors).toBe(true);

    const cycles = cycle
      .getErrorSummary()
      .split("\n")
      .filter((message) => message.includes("Circular extends reference"));

    expect(cycles).toHaveLength(2);
    expect(cycles[0]).toContain("left.json");
    expect(cycles[1]).toContain("right.json");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
