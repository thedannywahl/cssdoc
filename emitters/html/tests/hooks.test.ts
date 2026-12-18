import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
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
/** @component private-card
 * @internal
 */ .private-card {}`;

const theme: HtmlTheme = {
  id: "hook-test",
  contractVersion: 1,
  css: ":root { --cssdoc-color-background: #fff; }",
};

test("pseudo-element hooks receive only projected part pseudo descriptions", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @pseudo .card__body::before {@private} - Secret prose.
 */ .card {}
.card__body::before {}`);
  entry.parts[0].pseudoElements![0].description = "Secret prose.";
  let called = false;
  const html = renderPage(entry, {
    hooks: {
      sections: [
        {
          key: "pseudoElements",
          render: ({ entry: projected, defaultContent }) => {
            called = true;

            expect(projected.parts[0].pseudoElements?.[0].description).toBeUndefined();
            expect(defaultContent).not.toContain("Secret prose.");

            return defaultContent;
          },
        },
      ],
    },
  });

  expect(called).toBe(true);
  expect(html).not.toContain("Secret prose.");
});

test("state hooks receive only projected part state descriptions", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @cssstate .card__body:disabled {@private} - Secret prose.
 */ .card {}
.card__body:disabled {}`);
  entry.parts[0].states![0].description = "Secret prose.";
  let called = false;
  const html = renderPage(entry, {
    hooks: {
      sections: [
        {
          key: "states",
          render: ({ entry: projected, defaultContent }) => {
            called = true;

            expect(projected.parts[0].states?.[0].description).toBeUndefined();
            expect(defaultContent).not.toContain("Secret prose.");

            return defaultContent;
          },
        },
      ],
    },
  });

  expect(called).toBe(true);
  expect(html).not.toContain("Secret prose.");
});

test("modifier hooks receive only projected part modifier descriptions", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card__body--secret {@private} - Secret prose.
 */ .card {}
.card__body--secret {}`);
  entry.parts[0].modifiers![0].description = "Secret prose.";
  let called = false;
  const html = renderPage(entry, {
    hooks: {
      sections: [
        {
          key: "modifiers",
          render: ({ entry: projected, defaultContent }) => {
            called = true;

            expect(projected.parts[0].modifiers?.[0].description).toBeUndefined();
            expect(defaultContent).not.toContain("Secret prose.");

            return defaultContent;
          },
        },
      ],
    },
  });

  expect(called).toBe(true);
  expect(html).not.toContain("Secret prose.");
});

test("modifier hooks redact owner-qualified private prose", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @part .body {@as body} - Body.
 * @modifier body.-secret {@private} - Secret prose.
 */ .card {}
.card .body.-secret {}`,
    { modifierConvention: "rscss" },
  );
  entry.parts[0].modifiers![0].description = "Secret prose.";
  let called = false;
  const html = renderPage(entry, {
    hooks: {
      sections: [
        {
          key: "modifiers",
          render: ({ entry: projected, defaultContent }) => {
            called = true;

            expect(projected.parts[0].modifiers?.[0].description).toBeUndefined();
            expect(defaultContent).not.toContain("Secret prose.");

            return defaultContent;
          },
        },
      ],
    },
  });

  expect(called).toBe(true);
  expect(html).not.toContain("Secret prose.");
});

test("hooks receive public part surfaces without private typed block values", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high", "low"] },
        inlineTags: ["private"],
      },
    }),
  );
  const [entry] = parseCssDocs(
    `/** @component card
 * @priority low {@private} - Secret priority.
 * @part .card__body {@as body} - Body.
 * @pseudo body::before - Decoration.
 * @cssstate body:disabled - Disabled.
 * @modifier .card__body--compact - Compact.
 */ .card {}
.card__body::before {}
.card__body:disabled {}
.card__body--compact {}`,
    { configuration },
  );
  let called = false;
  const html = renderPage(entry, {
    hooks: {
      sections: [
        {
          key: "parts",
          render: ({ entry: projected, defaultContent }) => {
            called = true;

            expect(JSON.stringify(projected)).not.toContain("Secret priority.");
            expect(projected.parts[0]).toMatchObject({
              pseudoElements: [{ name: "before", description: "Decoration." }],
              states: [{ name: "disabled", description: "Disabled." }],
              modifiers: [{ name: "card__body--compact", description: "Compact." }],
            });

            return defaultContent;
          },
        },
      ],
    },
  });

  expect(called).toBe(true);
  expect(html).not.toContain("Secret priority.");
  expect(JSON.stringify(entry)).toContain("Secret priority.");
});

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

test("section hooks can populate missing sections and omit empty results", () => {
  const [entry] = parseCssDocs(css);
  const rendered = renderPage(entry, {
    sectionOrder: ["parts", "modifiers"],
    hooks: {
      sections: [
        {
          key: "parts",
          render: ({ defaultContent, sectionTitle }) => {
            expect(defaultContent).toBe("");
            expect(sectionTitle).toBe("Parts");

            return "<p>Provided parts</p>";
          },
        },
        { key: "modifiers", render: () => "" },
        { key: "custom:empty", title: "Empty note", render: () => "" },
        { key: "custom:note", title: "Note", render: () => "<p>Custom note</p>" },
      ],
    },
  });

  expect(rendered).toContain(
    '<h2 class="cssdoc-section-heading" id="cssdoc-section-parts">Parts</h2>',
  );
  expect(rendered).toContain("<p>Provided parts</p>");
  expect(rendered).not.toContain('id="cssdoc-section-modifiers"');
  expect(rendered).not.toContain('id="cssdoc-section-custom_u3a_empty"');
  expect(rendered).toContain("<p>Custom note</p>");
});

test("document hooks can check URLs before adding links", () => {
  const [entry] = parseCssDocs(css);
  const rendered = renderPage(entry, {
    hooks: {
      document: ({ defaultHtml, isSafeUrl }) => {
        expect(isSafeUrl("https://example.com/")).toBe(true);
        expect(isSafeUrl("javascript:alert(1)")).toBe(false);

        return defaultHtml.replace("</body>", '<a href="https://example.com/">Help</a></body>');
      },
    },
  });

  expect(rendered).toContain('<a href="https://example.com/">Help</a>');
});

const invalidHookConfigurations: Array<[unknown, string]> = [
  [null, "HTML hooks must be an object."],
  [{ document: "not a function" }, "The HTML document hook must be a function."],
  [{ index: "not a function" }, "The HTML index hook must be a function."],
  [{ sections: null }, "HTML section hooks must be an array."],
  [{ sections: [null] }, "Each HTML section hook must be an object."],
  [{ sections: [{ render: () => "" }] }, "Each HTML section hook must have a string key."],
  [{ sections: [{ key: "parts" }] }, 'The HTML section hook "parts" must have a render function.'],
  [
    { sections: [{ key: "parts", title: "Parts", render: () => "" }] },
    'Built-in HTML section hook "parts" cannot override its title.',
  ],
  [
    { sections: [{ key: "custom:!", title: "Note", render: () => "" }] },
    'Invalid custom HTML section key "custom:!"',
  ],
  [
    { sections: [{ key: "custom:note", title: "  ", render: () => "" }] },
    'The custom HTML section hook "custom:note" needs a nonempty title.',
  ],
  [
    { sections: [{ key: "unknown", render: () => "" }] },
    'Unsupported HTML section hook key "unknown".',
  ],
];

test.each(invalidHookConfigurations)(
  "rejects malformed hook configuration %#",
  (hooks, message) => {
    const [entry] = parseCssDocs(css);
    const options: { hooks?: HtmlRenderHooks } = {};
    Reflect.set(options, "hooks", hooks);

    expect(() => renderPage(entry, options)).toThrow(message);
  },
);

test("wraps a non-string hook result with the page and validation error", () => {
  const [entry] = parseCssDocs(css);
  const hooks: HtmlRenderHooks = {};
  Reflect.set(hooks, "document", () => undefined);
  let caught: unknown;

  try {
    renderPage(entry, { hooks });
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(HtmlRenderHookError);

  const hookError = caught instanceof HtmlRenderHookError ? caught : undefined;

  expect(hookError?.message).toBe('HTML document hook failed for record page "card".');
  expect(hookError?.cause).toEqual(new TypeError("The HTML document hook must return a string."));
});

test("index hooks receive frozen public projections after internal filtering", () => {
  const entries = parseCssDocs(css);
  const internalEntry = entries.find((entry) => entry.name === "private-card");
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
  expect(rendered).not.toContain("private-card");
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
  const internalEntry = entries.find((entry) => entry.name === "private-card");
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

test("retained hook data cannot change another page, the index, or the input", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-hook-isolation-"));
  const entries = parseCssDocs(`/** @component alpha
 * @part .alpha__body - Alpha body.
 */ .alpha {} .alpha__body {}
/** @component beta
 * @part .beta__body - Beta body.
 */ .beta {} .beta__body {}`);
  const original = JSON.stringify(entries);
  let retainedPart: object | undefined;
  const visited: string[] = [];
  const mutations: boolean[] = [];

  try {
    const result = buildHtml({
      entries,
      outDir,
      hooks: {
        sections: [
          {
            key: "parts",
            render: ({ entry, defaultContent }) => {
              visited.push(entry.name);
              if (retainedPart) mutations.push(Reflect.set(retainedPart, "name", "changed"));
              retainedPart = entry.parts[0];
              mutations.push(Reflect.set(retainedPart, "description", "changed"));
              return defaultContent;
            },
          },
        ],
        index: ({ entries: projected, body }) => {
          expect(retainedPart).toBeDefined();

          mutations.push(Reflect.set(retainedPart!, "name", "changed"));

          expect(projected.map(({ name }) => name)).toEqual(["alpha", "beta"]);

          return body;
        },
      },
    });

    expect(visited).toEqual(["alpha", "beta"]);
    expect(mutations).toEqual([false, false, false, false]);
    expect(readFileSync(join(outDir, "alpha.html"), "utf8")).toContain("Alpha body.");
    expect(readFileSync(join(outDir, "beta.html"), "utf8")).toContain("Beta body.");
    expect(readFileSync(result.indexPath, "utf8")).not.toContain("changed");
    expect(JSON.stringify(entries)).toBe(original);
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
