import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import { CssDocLanguageService } from "../../src/service.ts";

test("doc-tag completion: `@` inside a /** */ comment in a stylesheet suggests cssdoc tags", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const completions = svc.completions(
    "/**\n * @",
    { line: 1, character: 4 },
    "components.css",
    "css",
  );
  const labels = completions.map((c) => c.label);

  expect(labels).toEqual(expect.arrayContaining(["@component", "@modifier", "@part", "@remarks"]));
  expect(labels).not.toContain("@link");
  expect(labels).not.toContain("@private");

  // Each suggestion carries a description of the tag's purpose alongside its kind.
  const remarks = completions.find((c) => c.label === "@remarks");

  expect(remarks?.kind).toBe(14);
  expect(remarks?.detail).toBe("block tag");
  expect(remarks?.documentation).toBe("Repeatable extended prose beyond the record summary.");
  // Not offered outside a doc comment, or in a non-stylesheet document.
  expect(svc.completions("@", { line: 0, character: 1 }, "a.css", "css")).toEqual([]);
  expect(svc.completions("/**\n * @", { line: 1, character: 4 }, "a.ts", "typescript")).toEqual([]);
});

test("inline completion offers inline tags and replaces only the tag name", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const text = "/** @remarks - Read {@link card}. */";
  const cursor = text.indexOf("@link") + 3;
  const completions = svc.completions(text, { line: 0, character: cursor }, "a.css", "css");

  expect(completions.map(({ label }) => label)).toContain("@link");
  expect(completions.map(({ label }) => label)).not.toContain("@component");
  expect(completions.find(({ label }) => label === "@link")?.textEdit).toEqual({
    range: {
      start: { line: 0, character: text.indexOf("@link") },
      end: { line: 0, character: text.indexOf("@link") + "@link".length },
    },
    newText: "@link",
  });

  const unfinished = "/** @remarks - Read {@li";

  expect(
    svc
      .completions(unfinished, { line: 0, character: unfinished.length }, "a.css", "css")
      .map(({ label }) => label),
  ).toContain("@link");
});

test("custom block headers offer only their permitted metadata", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["high"] },
        inlineTags: ["private"],
      },
    }),
  );
  const service = new CssDocLanguageService(createIndex("", { configuration }));
  service.setScopes([
    {
      dir: "",
      index: createIndex("", { configuration }),
      configuration,
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
      ruleOptions: undefined,
    },
  ]);
  const text = "/** @priority high {@priva} - prose */";
  const start = text.indexOf("@priva");
  const completions = service.completions(text, { line: 0, character: start + 3 }, "a.css", "css");

  expect(completions.map(({ label }) => label)).toEqual(["@private"]);
  expect(completions[0].textEdit).toEqual({
    range: {
      start: { line: 0, character: start },
      end: { line: 0, character: start + "@priva".length },
    },
    newText: "@private",
  });
});

test("custom block values replace the complete authored value", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "either",
        value: { kind: "enum", values: ["high", "normal"] },
      },
    }),
  );
  const service = new CssDocLanguageService(createIndex("", { configuration }));
  service.setScopes([
    {
      dir: "",
      index: createIndex("", { configuration }),
      configuration,
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
      ruleOptions: undefined,
    },
  ]);
  const text = "/** @priority - hig */";
  const start = text.indexOf("hig");
  const completions = service.completions(text, { line: 0, character: start + 2 }, "a.css", "css");

  expect(completions.map(({ label }) => label)).toEqual(["high", "normal"]);
  expect(completions[0].textEdit).toEqual({
    range: {
      start: { line: 0, character: start },
      end: { line: 0, character: start + 3 },
    },
    newText: '"high"',
  });
});

test("doc-tag completion replaces the complete tag without duplicating @", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  for (const [text, position, end] of [
    ["/**\n * @\n */", { line: 1, character: 4 }, 4],
    ["/**\n * @pa\n */", { line: 1, character: 6 }, 6],
    ["/**\n * @pold\n */", { line: 1, character: 5 }, 8],
    ["/**\r\n * 😀 @pa\r\n */", { line: 1, character: 9 }, 9],
  ] as const) {
    const part = svc.completions(text, position, "a.css", "css").find((c) => c.label === "@part");
    const start = text.split("\n")[position.line].indexOf("@");

    expect(part?.textEdit).toEqual({
      range: {
        start: { line: position.line, character: start },
        end: { ...position, character: end },
      },
      newText: "@part",
    });
  }
});

test("directive tag completion suggests applicable tags and replaces the full partial name", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const text = "/* cssdoc-disable undocumented-surface(@modold) */";
  const cursor = text.indexOf("old");
  const completions = svc.completions(text, { line: 0, character: cursor }, "a.css", "css");

  expect(completions.map(({ label }) => label)).toContain("@modifier");
  expect(completions.map(({ label }) => label)).not.toContain("@summary");
  expect(completions.find(({ label }) => label === "@modifier")?.textEdit).toEqual({
    range: {
      start: { line: 0, character: text.indexOf("@mod") },
      end: { line: 0, character: text.indexOf(")") },
    },
    newText: "@modifier",
  });
});

test("directive tag completion works in embedded CSS and ignores host strings", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const text = "<style>/* cssdoc-disable empty-prose(@rem) */</style><p>empty-prose(@rem</p>";
  const offset = text.indexOf("@rem") + "@rem".length;

  expect(
    svc.completions(text, { line: 0, character: offset }, "a.html", "html").map((c) => c.label),
  ).toContain("@remarks");

  const outside = text.lastIndexOf("@rem") + "@rem".length;

  expect(svc.completions(text, { line: 0, character: outside }, "a.html", "html")).toEqual([]);
});

test("release-stage completion suggests configured values and replaces a partial value", () => {
  const configuration = new CssDocConfiguration();
  configuration.addReleaseStages(["preview"]);
  configuration.removeReleaseStages(["experimental"]);
  const service = new CssDocLanguageService(createIndex("", { configuration }));
  service.setScopes([
    {
      dir: "",
      index: createIndex("", { configuration }),
      configuration,
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
      ruleOptions: undefined,
    },
  ]);
  const stageText = "/**\n * @stage pre\n */";
  const stagePosition = { line: 1, character: 13 };
  const completions = service.completions(stageText, stagePosition, "components.css", "css");

  expect(completions.map((item) => item.label)).toEqual(["alpha", "beta", "stable", "preview"]);
  expect(completions.find((item) => item.label === "preview")?.textEdit).toEqual({
    range: {
      start: { line: 1, character: 10 },
      end: stagePosition,
    },
    newText: "preview",
  });
});

test("qualified pseudo completions use CSS-backed part surfaces and replace the subject", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::
 */
.card {}
.card__body::before {}
.card__body::after {}`;
  const result = service.completions(text, { line: 2, character: 17 }, "card.css", "css");

  expect(result.map((item) => item.label)).toEqual(["body::after", "body::before"]);
  expect(result.find((item) => item.label === "body::before")?.textEdit).toEqual({
    range: { start: { line: 2, character: 11 }, end: { line: 2, character: 17 } },
    newText: "body::before",
  });
  expect(service.completions(text, { line: 4, character: 4 }, "card.css", "css")).toEqual([]);
});

test("qualified state completions use CSS-backed surfaces and replace the subject", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:
 */
.card {}
.card__body:disabled {}
.card__body:checked {}`;
  const result = service.completions(text, { line: 2, character: 18 }, "card.css", "css");

  expect(result.map((item) => item.label)).toEqual(["body:checked", "body:disabled"]);
  expect(result.find((item) => item.label === "body:disabled")?.textEdit).toEqual({
    range: { start: { line: 2, character: 13 }, end: { line: 2, character: 18 } },
    newText: "body:disabled",
  });
});

test("qualified modifier completions replace only the authored subject", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const text = `/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.
 */
.card {}
.card__body {}
.card__body--compact {}`;
  const result = service.completions(text, { line: 2, character: 18 }, "card.css", "css");

  expect(result.map((item) => item.label)).toContain("body.card__body--compact");
  expect(result.find((item) => item.label === "body.card__body--compact")?.textEdit).toEqual({
    range: { start: { line: 2, character: 13 }, end: { line: 2, character: 18 } },
    newText: "body.card__body--compact",
  });
});

test("qualified state completions work in embedded CSS and do not suggest ambiguous aliases", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const text = `<style>/** @component card
 * @part .card__head {@as content}
 * @part .card__body {@as content}
 * @cssstate 
 */
.card {}
.card__head:disabled {}
.card__body:checked {}</style>`;
  const result = service.completions(text, { line: 3, character: 13 }, "card.html", "html");

  expect(result.map((item) => item.label)).toEqual([
    "card__body:checked",
    ".card__body:checked",
    "card__head:disabled",
    ".card__head:disabled",
  ]);
});

test("pseudo completions avoid ambiguous aliases and work in embedded CSS", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const text = `<style>/** @component card
 * @part .card__head {@as content}
 * @part .card__body {@as content}
 * @pseudo 
 */
.card {}
.card__head::before {}
.card__body::after {}</style>`;
  const result = service.completions(text, { line: 3, character: 11 }, "card.html", "html");

  expect(result.map((item) => item.label)).toEqual([
    "card__body::after",
    ".card__body::after",
    "card__head::before",
    ".card__head::before",
  ]);
});
