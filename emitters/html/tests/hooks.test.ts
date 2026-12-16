import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import {
  buildHtml,
  HtmlRenderHookError,
  renderIndex,
  renderPage,
  type HtmlRenderHooks,
  type HtmlTheme,
} from "../src/index.ts";

const css = `/** @component card - A documented card.
 * @modifier .card--busy - Busy.
 * @related button
 */ .card {}
.card--busy {}
/** @component button - A button. */ .button {}
/** @component hidden
 * @internal
 */ .hidden {}`;

const theme: HtmlTheme = {
  id: "hook-test",
  contractVersion: 1,
  css: ":root { --cssdoc-color-background: #fff; }",
};

test("replaces built-in sections and inserts custom sections before Related", () => {
  const [entry] = parseCssDocs(css);
  const rendered = renderPage(entry, {
    sectionOrder: ["related", "modifiers"],
    hooks: {
      sections: [
        {
          key: "modifiers",
          render: (context) => {
            expect(context.defaultContent).toContain("card--busy");
            expect(Reflect.set(context.entry, "name", "changed")).toBe(false);

            return `<p id="replacement">${context.escapeHtml(context.entry.name)}</p>`;
          },
        },
        {
          key: "custom:usage-note",
          title: "Usage note",
          render: (context) => `<p id="custom-note">${context.escapeHtml(context.entry.name)}</p>`,
        },
      ],
    },
  });

  expect(rendered).toContain('<p id="replacement">card</p>');
  expect(rendered).toContain(
    '<h2 class="cssdoc-section-heading" id="cssdoc-section-custom_u3a_usage-note">Usage note</h2>',
  );
  expect(rendered.indexOf('id="custom-note"')).toBeLessThan(rendered.indexOf(">Related</h2>"));
  expect(rendered).not.toContain("card--busy - Busy");
  expect(entry.name).toBe("card");
});

test("index hooks receive frozen public projections after internal filtering", () => {
  const entries = parseCssDocs(css);
  const internalEntry = entries.find((entry) => entry.name === "hidden");
  if (internalEntry) internalEntry.visibility = "internal";
  const rendered = renderIndex(entries, {
    includeInternal: false,
    hooks: {
      index: (context) => {
        expect(context.entries.map((entry) => entry.name)).toEqual(["card", "button"]);
        expect(Object.isFrozen(context.entries)).toBe(true);
        expect(Object.isFrozen(context.entries[0])).toBe(true);
        expect(Object.isFrozen(context.entries[0].modifiers)).toBe(true);
        expect(Reflect.set(context.entries[0], "name", "changed")).toBe(false);
        expect(context.defaultHtml).toBe(context.body);

        return `${context.body}\n<p id="index-hook">${context.entries
          .map((entry) => context.escapeHtml(entry.name))
          .join(", ")}</p>`;
      },
    },
  });

  expect(rendered).toContain('<p id="index-hook">card, button</p>');
  expect(rendered).not.toContain("hidden");
  expect(entries.find((entry) => entry.name === "card")?.name).toBe("card");
});

test("build forwards theme and hooks through nested pages and the index", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-hooks-"));
  const hooks: HtmlRenderHooks = {
    document: (context) =>
      context.defaultHtml.replace(
        "</body>",
        `<footer data-kind="${context.kind}" data-base="${context.escapeHtml(context.baseHref)}"></footer></body>`,
      ),
    index: (context) =>
      `${context.body}\n<p id="index-hook">${context.entries.map((entry) => entry.name).join(", ")}</p>`,
    sections: [
      {
        key: "custom:note",
        title: "Consumer note",
        render: (context) => `<p id="custom-note">${context.escapeHtml(context.entry.name)}</p>`,
      },
    ],
  };
  const entries = parseCssDocs(css);
  const internalEntry = entries.find((entry) => entry.name === "hidden");
  if (internalEntry) internalEntry.visibility = "internal";

  try {
    const result = buildHtml({
      entries,
      outDir,
      destinations: { card: "nested/card" },
      theme,
      hooks,
    });
    const card = readFileSync(join(outDir, "nested/card.html"), "utf8");
    const index = readFileSync(result.indexPath, "utf8");

    expect(result.pages).toContain(join(outDir, "nested/card.html"));
    expect(card).toContain("--cssdoc-color-background: #fff;");
    expect(card).toContain('data-kind="record" data-base=".."');
    expect(card).toContain('<p id="custom-note">card</p>');
    expect(index).toContain('data-kind="index" data-base="./"');
    expect(index).toContain('<p id="index-hook">button, card</p>');
    expect(index).toContain("--cssdoc-color-background: #fff;");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("pure renderers and builds agree for a themed nested record and index", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-parity-"));
  const entries = parseCssDocs("/** @component card - A card. */ .card {}");
  const destinations = { card: "nested/card" };
  const hooks: HtmlRenderHooks = {
    sections: [
      {
        key: "custom:note",
        title: "Note",
        render: ({ entry, escapeHtml }) => `<p>${escapeHtml(entry.name)}</p>`,
      },
    ],
  };
  try {
    const result = buildHtml({ entries, outDir, destinations, theme, hooks });
    const page = renderPage(
      entries[0],
      { indexHref: "../index.html", theme, hooks },
      { baseHref: "..", extension: ".html", destinations },
    );
    const index = renderIndex(entries, { destinations, theme, hooks });

    expect(readFileSync(join(outDir, "nested/card.html"), "utf8")).toBe(page);
    expect(readFileSync(result.indexPath, "utf8")).toBe(index);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("hook failures identify the page and happen before build writes", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-hook-error-"));
  const cause = new Error("index callback failed");
  let caught: unknown;

  try {
    try {
      buildHtml({
        css,
        sourceKey: "components.css",
        outDir,
        hooks: {
          index: () => {
            throw cause;
          },
        },
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(HtmlRenderHookError);

    const hookError = caught instanceof HtmlRenderHookError ? caught : undefined;

    expect(hookError?.message).toBe('HTML index hook failed for index page "index".');
    expect(hookError?.cause).toBe(cause);

    expect(readdirSync(outDir)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects duplicate canonical section hooks before build writes", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-duplicate-hooks-"));

  try {
    expect(() =>
      buildHtml({
        css,
        sourceKey: "components.css",
        outDir,
        hooks: {
          sections: [
            { key: "usage", render: () => "<p>First</p>" },
            { key: "remarks:usage", render: () => "<p>Second</p>" },
          ],
        },
      }),
    ).toThrow('Duplicate HTML section hook key "remarks:usage".');
    expect(readdirSync(outDir)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
