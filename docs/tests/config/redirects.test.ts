import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { guideRedirects, writeGuideRedirects } from "../../.vitepress/config/redirects.ts";

test("writes each old guide route for new-layout versions without changing old releases", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-redirects-"));
  try {
    const source = join(root, "current");
    const archive = join(root, "archive");
    const output = join(root, "dist");
    mkdirSync(join(source, "guide/write"), { recursive: true });
    mkdirSync(archive);
    writeFileSync(join(source, "guide/write/authoring.md"), "# Authoring");
    writeFileSync(join(source, "playground.md"), "# Playground");
    writeGuideRedirects(output, "/docs/", [
      { key: "1.0", source, latest: true },
      { key: "0.20", source: archive, latest: false },
    ]);
    for (const [oldName, destination] of Object.entries(guideRedirects)) {
      for (const prefix of ["", "1.0"]) {
        const content = readFileSync(join(output, prefix, "guide", `${oldName}.html`), "utf8");

        expect(content).toContain(`url=/docs/1.0${destination}`);
        expect(content).toContain(
          `rel="canonical" href="https://cssdoc.dev/docs/1.0${destination}"`,
        );
      }

      expect(existsSync(join(output, "0.20/guide", `${oldName}.html`))).toBe(false);
    }

    expect(() => writeGuideRedirects(output, "/", [{ key: "1.0", source, latest: true }])).toThrow(
      "Refusing to overwrite documentation page",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("doesn't redirect an archived playground after its page is removed", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-archive-redirects-"));
  try {
    const source = join(root, "archive");
    const output = join(root, "dist");
    mkdirSync(join(source, "guide/write"), { recursive: true });
    writeFileSync(join(source, "guide/write/authoring.md"), "# Authoring");
    writeGuideRedirects(output, "/", [{ key: "1.0", source, latest: false }]);

    expect(existsSync(join(output, "1.0/guide/authoring.html"))).toBe(true);
    expect(existsSync(join(output, "1.0/guide/playground.html"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("sends the catalog's old guide route to the API overview", () => {
  expect(guideRedirects.packages).toBe("/api/");
});

test("redirects old 1.0 API pages under /reference/ to the generated package pages", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-api-redirects-"));
  try {
    const source = join(root, "current");
    const output = join(root, "dist");
    const api = join(source, "api/packages/@cssdoc");
    mkdirSync(join(source, "guide/write"), { recursive: true });
    mkdirSync(join(api, "core/functions"), { recursive: true });
    mkdirSync(join(api, "regex/variables"), { recursive: true });
    writeFileSync(join(source, "guide/write/authoring.md"), "# Authoring");
    for (const page of [
      "core/index.md",
      "core/functions/parseCssDocs.md",
      "core/functions/reindex.md",
      "regex/index.md",
      "regex/variables/ALPHA.md",
    ]) {
      writeFileSync(join(api, page), "# API");
    }
    writeGuideRedirects(output, "/docs/", [{ key: "1.0", source, latest: true }]);
    const target = (file: string): string =>
      readFileSync(join(output, file), "utf8").split("url=")[1].split('"')[0];
    for (const prefix of ["", "1.0/"]) {
      expect(target(`${prefix}reference/@cssdoc/core/index.html`)).toBe(
        "/docs/1.0/api/packages/@cssdoc/core/",
      );
      expect(target(`${prefix}reference/@cssdoc/core/functions/parseCssDocs.html`)).toBe(
        "/docs/1.0/api/packages/@cssdoc/core/functions/parseCssDocs",
      );
      expect(target(`${prefix}reference/@cssdoc/core/functions/reindex.html`)).toBe(
        "/docs/1.0/api/packages/@cssdoc/core/functions/reindex",
      );
      expect(target(`${prefix}reference/packages/regex/src/index.html`)).toBe(
        "/docs/1.0/api/packages/@cssdoc/regex/",
      );
      expect(target(`${prefix}reference/packages/regex/src/variables/ALPHA.html`)).toBe(
        "/docs/1.0/api/packages/@cssdoc/regex/variables/ALPHA",
      );
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
