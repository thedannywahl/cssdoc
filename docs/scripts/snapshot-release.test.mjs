import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import buttonExample from "../.vitepress/button-example.data.ts";
import { snapshotRelease } from "./snapshot-release.mts";

test("builds a self-contained release playground and freezes API, reference data, and snippets", async () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const target = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-"));
  try {
    await snapshotRelease(root, target, { key: "1.0.0", version: "1.0.0" });
    const read = (file) => readFileSync(join(target, file), "utf8");
    expect(read("docs/guide/playground.md")).toContain('<CssdocPlayground version="1.0.0" />');
    expect(read("docs/guide/grammar.md")).not.toContain("<<<");
    const example = readFileSync(join(root, "examples/button/button.css"), "utf8")
      .split("/* #region component */\n")[1]
      .split("\n/* #endregion component */")[0];
    expect(read("docs/guide/authoring.md")).toContain(`\`\`\`css\n${example}\n\`\`\``);
    expect(read("docs/guide/authoring.md")).not.toContain("<<<");
    expect(read("docs/guide/authoring.md")).not.toContain("examples/button/");
    expect(read("docs/guide/authoring.md")).toContain("../snapshot/button-example");
    expect(read("docs/guide/authoring.md")).not.toContain(".vitepress/button-example");
    expect(read("docs/snapshot/button-example.ts")).toBe(
      `export const data = ${JSON.stringify(buttonExample.load())};\n`,
    );
    expect(read("docs/guide/config-reference.md")).not.toContain("<<<");
    expect(read("docs/guide/config-reference.md")).not.toContain("schemas/next/");
    expect(read("docs/guide/config.md")).toContain("schemas/1.0.0/cssdoc.schema.json");
    expect(read("docs/guide/config.md")).not.toContain("schemas/next/");
    expect(read("docs/guide/lint-reference.md")).toContain("../snapshot/lint-rule-reference");
    expect(read("docs/snapshot/lint-rule-reference.ts")).toContain("export const data = ");
    expect(read("docs/snapshot/pattern-reference.ts")).toContain("export const data = ");
    expect(read("examples/tabs-bem/tabs.css")).toBe(
      readFileSync(join(root, "examples/tabs-bem/tabs.css"), "utf8"),
    );
    expect(read("examples/tabs-bem/cssdoc.json")).toContain("schemas/1.0.0/cssdoc.schema.json");
    expect(read("examples/tabs-bem/cssdoc.json")).not.toContain("schemas/next/");
    expect(read("examples/tabs-bare/cssdoc.jsonc")).toContain("schemas/1.0.0/cssdoc.schema.json");
    expect(readdirSync(join(target, "examples")).toSorted()).toEqual(
      readdirSync(join(root, "examples")).toSorted(),
    );
    expect(existsSync(join(target, "docs/reference/typedoc-sidebar.json"))).toBe(true);
    expect(read("docs/snapshot/sidebar.json")).toContain("/reference/");
    expect(read("playground/dist/playground.js")).toContain('import "./playground.css";');
    expect(read("playground/dist/playground.css")).toContain(".code-editor");
    const scripts = readdirSync(join(target, "playground/dist"))
      .filter((name) => name.endsWith(".js"))
      .map((name) => read(`playground/dist/${name}`))
      .join("\n");
    expect(scripts).toContain("schemas/1.0.0/cssdoc.schema.json");
    expect(scripts).not.toContain("schemas/next/cssdoc.schema.json");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
}, 60_000);
