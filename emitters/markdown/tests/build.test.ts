import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { buildCssApi } from "../src/build.ts";

test("Markdown builds preserve public projection and explicitly included private examples", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-private-"));
  const css = `/** @component child
 * @example docs - Visible example.
 * @example docs {@private} - Secret example.
 */ .child {}`;
  try {
    const publicBuild = buildCssApi({ css, outDir });
    expect(readFileSync(publicBuild.pages[0], "utf8")).not.toContain("Secret example.");
    const privateBuild = buildCssApi({ css, outDir, includePrivate: true });
    expect(readFileSync(privateBuild.pages[0], "utf8")).toContain("Secret example.");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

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

test("writes nested destinations and retains renamed top-level pages", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-nested-"));
  try {
    buildCssApi({
      css: "/** @component first */ .first {}\n/** @component second */ .second {}",
      outDir,
      destinations: { first: "forms/first", second: "renamed" },
    });
    expect(readFileSync(join(outDir, "forms", "first.md"), "utf8")).toContain("# first");
    expect(readFileSync(join(outDir, "renamed.md"), "utf8")).toContain("# second");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("preflights obstructed nested paths before writing any pages", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-obstructed-"));
  try {
    writeFileSync(join(outDir, "forms"), "keep");
    expect(() =>
      buildCssApi({
        css: "/** @component alpha */ .alpha {}\n/** @component button */ .button {}",
        outDir,
        destinations: { button: "forms/button" },
      }),
    ).toThrow(/not a directory/u);
    expect(readdirSync(outDir)).toEqual(["forms"]);
    expect(readFileSync(join(outDir, "forms"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects case-insensitive collisions before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-case-"));
  try {
    expect(() =>
      buildCssApi({
        css: "/** @component index */ .index {}",
        outDir,
        destinations: { index: "INDEX" },
      }),
    ).toThrow(/collision/u);
    expect(readdirSync(outDir)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects programmatic destinations outside the output directory", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-escape-"));
  try {
    expect(() =>
      buildCssApi({
        css: "/** @component button */ .button {}",
        outDir,
        destinations: { button: "../escape" },
      }),
    ).toThrow(/escapes the output directory/u);
    expect(readdirSync(outDir)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects nonportable programmatic destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-invalid-destination-"));
  try {
    writeFileSync(join(outDir, "index.md"), "existing");
    for (const destination of ["Button", "forms/nul", "com1", "forms/button.md", "foo//bar"]) {
      expect(() =>
        buildCssApi({
          css: "/** @component button */ .button {}",
          outDir,
          destinations: { button: destination },
        }),
      ).toThrow(/Invalid output destination/u);
      expect(readFileSync(join(outDir, "index.md"), "utf8")).toBe("existing");
      expect(readdirSync(outDir)).toEqual(["index.md"]);
    }
    expect(() =>
      buildCssApi({
        css: "/** @component button */ .button {}",
        outDir,
        destinations: { missing: "NUL" },
      }),
    ).toThrow(/Invalid output destination/u);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects planned file and directory collisions without changing existing output", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-planned-"));
  try {
    writeFileSync(join(outDir, "index.md"), "existing");
    expect(() =>
      buildCssApi({
        css: "/** @component first */ .first {}\n/** @component second */ .second {}",
        outDir,
        destinations: { first: "forms", second: "forms.md/button" },
      }),
    ).toThrow(/collision/u);
    expect(readdirSync(outDir)).toEqual(["index.md"]);
    expect(readFileSync(join(outDir, "index.md"), "utf8")).toBe("existing");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects symlinked parents and reserved sidebar collisions before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-symlink-"));
  const target = mkdtempSync(join(tmpdir(), "cssdoc-md-target-"));
  try {
    symlinkSync(target, join(outDir, "forms"), "dir");
    expect(() =>
      buildCssApi({
        css: "/** @component button */ .button {}",
        outDir,
        destinations: { button: "forms/button" },
      }),
    ).toThrow(/symbolic link/u);
    expect(() => buildCssApi({ css: "", outDir, sidebarFileName: "index.md" })).toThrow(
      /collision/u,
    );
    expect(readdirSync(outDir)).toEqual(["forms"]);
    expect(readdirSync(target)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
    rmSync(target, { recursive: true, force: true });
  }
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
