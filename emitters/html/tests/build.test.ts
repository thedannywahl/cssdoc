import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { buildHtml } from "../src/index.ts";
import { CSS } from "./html-fixture.ts";

test("removes stale generated HTML pages without touching authored files", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-stale-"));
  try {
    buildHtml({ css: "/** @component secret */ .secret {}", sourceKey: "card.css", outDir });
    writeFileSync(join(outDir, "authored.html"), "keep");
    buildHtml({ css: "/** @component public */ .public {}", sourceKey: "card.css", outDir });

    expect(existsSync(join(outDir, "secret.html"))).toBe(false);
    expect(readFileSync(join(outDir, "authored.html"), "utf8")).toBe("keep");
    expect(existsSync(join(outDir, "public.html"))).toBe(true);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects unsafe HTML manifests before modifying output", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-manifest-"));
  try {
    writeFileSync(join(outDir, "index.html"), "keep");
    writeFileSync(
      join(outDir, ".cssdoc-html-pages.json"),
      JSON.stringify({ version: 1, pages: ["../secret.html"] }),
    );

    expect(() => buildHtml({ css: "", sourceKey: "card.css", outDir })).toThrow(
      /Invalid CSS page manifest/u,
    );
    expect(readFileSync(join(outDir, "index.html"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("HTML single-source builds require a portable source key and reject arrays", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-source-"));
  try {
    const css = "/** @component card */ .card {}";

    expect(() => buildHtml({ outDir })).toThrow(/source is required/u);
    expect(() => buildHtml({ css, outDir })).toThrow(/portable sourceKey/u);
    expect(() => buildHtml({ css, sourceKey: "../card.css", outDir })).toThrow(
      /portable sourceKey/u,
    );
    expect(() => {
      Reflect.apply(buildHtml, undefined, [{ css: [css, css], sourceKey: "card.css", outDir }]);
    }).toThrow(/single source string/u);
    expect(() => buildHtml({ entries: [], css, sourceKey: "card.css", outDir })).toThrow(
      /either entries or a CSS source/u,
    );

    const result = buildHtml({ css, sourceKey: "src/card.css", outDir });

    expect(result.entries[0].source?.file).toBe("src/card.css");

    const index = createIndex(css, { file: "src/card.css" });

    expect(buildHtml({ index, outDir }).entries[0].source?.file).toBe("src/card.css");
    expect(() => buildHtml({ index, css, sourceKey: "card.css", outDir })).toThrow(
      /either an index/u,
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("preflights duplicate HTML output destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-collision-"));

  expect(() =>
    buildHtml({
      css: "/** @component first */ .first {}\n/** @component second */ .second {}",
      sourceKey: "fixture.css",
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

test("writes nested HTML destinations with a working index link", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-nested-"));
  try {
    buildHtml({
      css: "/** @component button */ .button {}",
      sourceKey: "fixture.css",
      outDir,
      destinations: { button: "forms/button" },
    });
    const page = readFileSync(join(outDir, "forms", "button.html"), "utf8");

    expect(page).toContain('href="../index.html"');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects obstructed and case-colliding HTML destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-obstructed-"));
  try {
    writeFileSync(join(outDir, "forms"), "keep");

    expect(() =>
      buildHtml({
        css: "/** @component alpha */ .alpha {}\n/** @component button */ .button {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { button: "forms/button" },
      }),
    ).toThrow(/not a directory/u);
    expect(() =>
      buildHtml({
        css: "/** @component index */ .index {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { index: "INDEX" },
      }),
    ).toThrow(/collision/u);
    expect(readdirSync(outDir)).toEqual(["forms"]);
    expect(readFileSync(join(outDir, "forms"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("buildHtml writes a page per record and an index linking to them", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-"));
  const result = buildHtml({ css: CSS, sourceKey: "fixture.css", outDir });

  expect(result.pages).toHaveLength(1);

  const index = readFileSync(result.indexPath, "utf8");

  expect(index).toContain(`href="button.html"`);

  const page = readFileSync(result.pages[0], "utf8");

  expect(page).toContain(`<a href="index.html">← Index</a>`);
});

test("buildHtml omits internal records by default and includes them on request", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-visibility-"));
  const css = `
/** @component public-card */
.public-card {}

/** @component author-note {@private} */
.author-note {}
`;
  const result = buildHtml({ css, sourceKey: "fixture.css", outDir });

  expect(result.entries.map((entry) => entry.name)).toEqual(["public-card"]);
  expect(result.pages).toHaveLength(1);
  expect(readFileSync(result.indexPath, "utf8")).not.toContain("author-note");

  const internal = buildHtml({ css, sourceKey: "fixture.css", outDir, includeInternal: true });

  expect(internal.entries.map((entry) => entry.name)).toEqual(["author-note", "public-card"]);
  expect(readFileSync(join(outDir, "author-note.html"), "utf8")).toContain("internal");
});
