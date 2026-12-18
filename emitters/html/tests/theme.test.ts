import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { parseCssDocs } from "@cssdoc/core";
import type { SectionKey } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { buildHtml, renderIndex, renderPage } from "../src/index.ts";
import { sectionAnchorId, table } from "../src/sections.ts";
import type { HtmlTheme } from "../src/theme.ts";

const css = `/** @component card - A documented card.
 * @remarks usage - Use the card.
 * @modifier .card--busy - Busy.
 */ .card {}
.card--busy {}
/** @component button */ .button {}`;

const theme: HtmlTheme = {
  id: 'brand" theme',
  contractVersion: 1,
  css: `
:root {
  --cssdoc-color-background: #f5f8fc;
  --cssdoc-color-text: #18324a;
  --cssdoc-color-link: #075e9b;
  --cssdoc-font-family-body: "Atkinson Hyperlegible", system-ui, sans-serif;
}
`,
};

test("applies theme and language to all three public render paths", () => {
  const [entry] = parseCssDocs(css);
  const page = renderPage(entry, { theme, language: "en-GB" });
  const index = renderIndex([entry], { theme, language: "en-GB" });

  for (const html of [page, index]) {
    expect(html).toContain('<html lang="en-GB">');
    expect(html).toContain('data-cssdoc-theme="brand&quot; theme"');
    expect(html).toContain("--cssdoc-color-background: #f5f8fc;");
    expect(html).toContain(
      '--cssdoc-font-family-body: "Atkinson Hyperlegible", system-ui, sans-serif;',
    );
    expect(html.indexOf("--cssdoc-color-background: Canvas;")).toBeLessThan(
      html.indexOf("--cssdoc-color-background: #f5f8fc;"),
    );
  }

  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-theme-"));
  try {
    const result = buildHtml({
      css,
      sourceKey: "components.css",
      outDir,
      destinations: { card: "nested/card" },
      theme,
      language: "en-GB",
    });
    const generated = [
      readFileSync(join(outDir, "index.html"), "utf8"),
      readFileSync(join(outDir, "nested/card.html"), "utf8"),
      readFileSync(
        result.pages.find((path) => path.endsWith("button.html"))!,
        "utf8",
      ),
    ];

    for (const html of generated) {
      expect(html).toContain('<html lang="en-GB">');
      expect(html).toContain('data-cssdoc-theme="brand&quot; theme"');
      expect(html).toContain("--cssdoc-color-background: #f5f8fc;");
    }
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test.each(["</style>", "/* </STYLE with a comment */"])(
  "rejects a closing style sequence in theme CSS before writing: %s",
  (unsafeCss) => {
    const [entry] = parseCssDocs(css);
    const unsafeTheme = { ...theme, css: unsafeCss };
    const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-unsafe-theme-"));
    try {
      expect(() => renderPage(entry, { theme: unsafeTheme })).toThrow(TypeError);
      expect(() => renderIndex([entry], { theme: unsafeTheme })).toThrow(TypeError);
      expect(() =>
        buildHtml({ css, sourceKey: "components.css", outDir, theme: unsafeTheme }),
      ).toThrow(TypeError);
      expect(readdirSync(outDir)).toEqual([]);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  },
);

test("validates BCP 47 language tags before filesystem writes", () => {
  const [entry] = parseCssDocs(css);
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-invalid-language-"));
  try {
    expect(() => renderPage(entry, { language: "en_US" })).toThrow(TypeError);
    expect(() => renderIndex([entry], { language: "en_US" })).toThrow(TypeError);
    expect(() =>
      buildHtml({ css, sourceKey: "components.css", outDir, language: "en_US" }),
    ).toThrow(TypeError);
    expect(readdirSync(outDir)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects empty theme IDs and unsupported contract versions", () => {
  const [entry] = parseCssDocs(css);
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-invalid-theme-"));
  const invalidThemes: HtmlTheme[] = [
    { id: "", contractVersion: 1, css: "" },
    { id: "future", contractVersion: 1, css: "" },
  ];
  Object.defineProperty(invalidThemes[1], "contractVersion", { value: 2 });

  try {
    for (const invalidTheme of invalidThemes) {
      expect(() => renderPage(entry, { theme: invalidTheme })).toThrow(TypeError);
      expect(() => renderIndex([entry], { theme: invalidTheme })).toThrow(TypeError);
      expect(() =>
        buildHtml({ css, sourceKey: "components.css", outDir, theme: invalidTheme }),
      ).toThrow(TypeError);
      expect(readdirSync(outDir)).toEqual([]);
    }
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("emits stable class names and collision-safe section anchors", () => {
  const [entry] = parseCssDocs(css);
  const html = renderPage(entry);
  const hostileKey: SectionKey = 'remarks:odd/# "key"';
  const hostileKind = 'odd/# "key"';
  const [hostileEntry] = parseCssDocs("/** @component card */ .card {}");
  hostileEntry.prose = [
    {
      tag: "remarks",
      header: "",
      text: "Content.",
      mode: "plain",
      remarkKind: hostileKind,
      enabled: true,
      field: "remarks",
      span: { start: 0, end: 0 },
    },
  ];
  const hostileHtml = renderPage(hostileEntry);

  expect(html).toContain('class="cssdoc-page"');
  expect(html).toContain('class="cssdoc-title"');
  expect(html).toContain('class="cssdoc-table"');
  expect(html).toContain('class="cssdoc-section-heading" id="cssdoc-section-remarks_u3a_usage"');
  expect(sectionAnchorId(hostileKey)).toBe(
    "cssdoc-section-remarks_u3a_odd_u2f__u23__u20__u22_key_u22_",
  );
  expect(sectionAnchorId(hostileKey)).toMatch(/^cssdoc-section-[\w-]+$/u);
  expect(hostileHtml).toContain(`id="${sectionAnchorId(`remarks:${hostileKind}`)}"`);
});

test("renders accessible landmarks, sections, and horizontally scrollable tables", () => {
  const [entry] = parseCssDocs(css);
  const page = renderPage(entry);
  const index = renderIndex([entry]);
  const wideTable = table(["Name", "Class", "Summary"], [["card", ".card", "A card."]], "Entries");

  expect(page.indexOf('class="cssdoc-skip-link"')).toBeLessThan(
    page.indexOf('<header class="cssdoc-header">'),
  );
  expect(page).toContain('<main class="cssdoc-main" id="cssdoc-main" tabindex="-1">');
  expect(page).toContain(
    '<section class="cssdoc-section" aria-labelledby="cssdoc-section-modifiers">',
  );
  expect(page).toContain('<th scope="col">Modifier</th>');
  expect(index).toContain('<caption class="cssdoc-sr-only">CSS API reference entries</caption>');
  expect(wideTable).toContain(
    '<div class="cssdoc-table-scroll cssdoc-table-scroll-wide" role="region" tabindex="0" aria-label="Scrollable table: Entries">',
  );
  expect(wideTable).toContain('<th scope="col">Summary</th>');
  expect(page).toContain("@media (max-width: 40rem)");
  expect(page).toContain("@media (forced-colors: active)");
  expect(page).toContain("@layer cssdoc.enhancements");
  expect(page).toContain("text-decoration: underline");
  expect(page).toContain("a:focus-visible");
});

test("keeps English as the default document language", () => {
  const [entry] = parseCssDocs(css);

  expect(renderPage(entry)).toContain('<html lang="en">');
  expect(renderIndex([entry])).toContain('<html lang="en">');
});

test("contains hidden captions and uses the page background for reduced transparency", () => {
  const [entry] = parseCssDocs(css);
  const html = renderPage(entry);

  expect(html).toContain(
    ".cssdoc-sr-only {\n  position: absolute;\n  inline-size: 1px;\n  block-size: 1px;\n  padding: 0;\n  margin: -1px;\n  overflow: hidden;",
  );
  expect(html).toContain(
    "@media (prefers-reduced-transparency: reduce) {\n  code, pre, .warn, .cssdoc-warning { background: var(--cssdoc-color-background, Canvas); }",
  );
});
