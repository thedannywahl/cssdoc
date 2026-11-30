import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { buildCssApi } from "../src/build.ts";

test("preflights duplicate Markdown output destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-collision-"));
  expect(() =>
    buildCssApi({
      css: "/** @component first */ .first {}\n/** @component second */ .second {}",
      outDir,
      destinations: {
        first: "shared",
        second: "shared",
      },
    }),
  ).toThrow(/output destination collision/u);
  expect(existsSync(outDir)).toBe(true);
  expect(readdirSync(outDir)).toEqual([]);
});

test("builds sorted pages from multiple SCSS sources", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-scss-pages-"));
  try {
    const result = buildCssApi({
      css: [
        "$color: red;\n/** @component zeta */\n.zeta { color: $color; }",
        "/** @component alpha */\n.alpha { color: $color; }",
      ],
      dialect: "scss",
      outDir,
      sidebarFileName: "custom-sidebar.json",
    });
    expect(result.entries.map((entry) => entry.name)).toEqual(["alpha", "zeta"]);
    expect(result.sidebarPath).toBe(join(outDir, "custom-sidebar.json"));
    expect(readFileSync(join(outDir, "zeta.md"), "utf8")).toContain("zeta");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("extracts embedded CSS and honors an explicit structure resolver", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-embedded-pages-"));
  try {
    const result = buildCssApi({
      css: `<style lang="scss">
$color: red;
/** @component panel
 * @structure
 * .panel { .widget {} }
 */
.panel { color: $color; }
</style>`,
      lang: "html",
      dialect: "scss",
      outDir,
      resolveComponent: (name) =>
        name === "widget" ? { name: "Widget", href: "/custom/widget" } : undefined,
    });
    expect(result.entries.map((entry) => entry.name)).toEqual(["panel"]);
    expect(readFileSync(join(outDir, "panel.md"), "utf8")).toContain("/custom/widget");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("does not duplicate a member declared from both sides", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-members-pages-"));
  try {
    buildCssApi({
      css: `/** @component panel
 * @member tab
 */ .panel {}
/** @component tab
 * @memberOf panel
 */ .tab {}`,
      outDir,
      baseHref: "/api/",
    });
    const page = readFileSync(join(outDir, "panel.md"), "utf8");
    expect(page.match(/\[tab\]\(\/api\/tab\.md\)/gu)).toHaveLength(1);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
