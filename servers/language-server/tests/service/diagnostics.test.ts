import * as embeddedApi from "@cssdoc/embedded";
import { createIndex } from "@cssdoc/index";
import { expect, test, vi } from "vite-plus/test";

import { CssDocLanguageService } from "../../src/service.ts";
import { EmbeddedIndexCache } from "../../src/service/embedded-index.ts";

test("embedded authoring hover recognizes dynamic part families without inventing selector names", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const source =
    "const style = css`/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-${size} {}`;";
  const offset = source.indexOf(".card__item-${size}") + 3;
  const before = source.slice(0, offset).split("\n");
  const position = { line: before.length - 1, character: before.at(-1)!.length };

  expect(service.hover(source, position, "/app/card.ts", "typescript")?.contents).toContain(
    "Dynamic items.",
  );

  const unknown = "const style = css`/** @component card */ .${prefix}card {}`;";
  const unknownPosition = { line: 0, character: unknown.indexOf(".${prefix}card") + 4 };

  expect(service.hover(unknown, unknownPosition, "/app/card.ts", "typescript")).toBeUndefined();
  expect(
    service.definition(unknown, unknownPosition, "/app/card.ts", "typescript"),
  ).toBeUndefined();
});

test("embedded diagnostics recognize dynamic part families", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const source =
    "const style = css`/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-${size} {}`;";

  expect(
    service
      .diagnostics(source, "typescript", "/app/card.ts")
      .filter(({ code }) => code === "surface-not-found"),
  ).toEqual([]);
});

test("embedded diagnostics don't borrow selectors from later templates", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const source = [
    "const first = css`/** @component card",
    " * @modifier .card--foreign - Not in this template.",
    " */ .card {}`;",
    "const second = css`.card--foreign {}`;",
  ].join("\n");

  expect(service.diagnostics(source, "typescript", "/app/card.ts")).toContainEqual(
    expect.objectContaining({ code: "surface-not-found" }),
  );
});

test("reuses the embedded parser analysis for unchanged diagnostics", () => {
  const source = `<template>A</template>
<style lang="scss">/** @component scss */ .scss { $color: red; }</style>
<style lang="less">/** @component less */ .less { .mixin(); }</style>`;
  const path = "/app/mixed.vue";
  const service = new CssDocLanguageService(createIndex(""));
  service.openDocument(path);
  const parser = vi.spyOn(embeddedApi, "projectionParser");
  try {
    service.diagnostics(source, "vue", path);
    const calls = parser.mock.calls.length;

    expect(calls).toBeGreaterThan(0);

    service.diagnostics(source, "vue", path);

    expect(parser).toHaveBeenCalledTimes(calls);

    service.diagnostics(source.replace(">A<", ">B<"), "vue", path);

    expect(parser).toHaveBeenCalledTimes(calls);
  } finally {
    parser.mockRestore();
  }
});

test("reports a parser diagnostic for unsupported indented Sass documents", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const source = "/** @component card - Card. */\n.card\n  color: red";
  const diagnostics = service.diagnostics(source, "sass", "/app/card.sass");
  const parserError = diagnostics.find(({ code }) => code === "cssdoc-parser");

  expect(parserError?.severity).toBe(1);
  expect(parserError?.message).toContain("Indented Sass syntax isn't supported");
  expect(
    service
      .diagnostics(
        "/** @component card - Card. */\n.card { color: red; }",
        "sass",
        "/app/card.sass",
      )
      .some(({ code }) => code === "cssdoc-parser"),
  ).toBe(false);
});

test("reports indented Sass in untitled and embedded documents", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const indented = ".card\n  color: red";
  for (const [source, languageId, path] of [
    [indented, "sass", undefined],
    [`<style lang="sass">\n${indented}\n</style>`, "vue", "/app/card.vue"],
  ] as const) {
    const error = service
      .diagnostics(source, languageId, path)
      .find(({ code }) => code === "cssdoc-parser");

    expect(error?.message).toContain("Indented Sass syntax isn't supported");
  }
});

test("reports an unclosed embedded comment at its original position", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const source =
    '😀\r\n<style lang="scss">/** @component broken</style>\r\n<style lang="scss">/** @component valid */ .valid {}</style>';
  const diagnostic = service
    .diagnostics(source, "vue", "/app/card.vue")
    .find(({ code }) => code === "cssdoc-parser");

  expect(diagnostic?.message).toContain("Unclosed comment");
  expect(diagnostic?.range.start).toEqual({ line: 1, character: '<style lang="scss">'.length });
});

test("keeps unaffected embedded records available while reporting an unfinished comment", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const source =
    '<template><div class="good"></div></template><style>/** unfinished</style><style>/** @component good - A good card. */ .good {}</style>';
  const path = "/app/card.vue";
  const position = (offset: number) => ({ line: 0, character: offset });
  const cache = new EmbeddedIndexCache(createIndex);

  expect(cache.index(source, path, "html", undefined).entries.map((entry) => entry.name)).toEqual([
    "good",
  ]);
  expect(service.diagnostics(source, "vue", path).map(({ code }) => code)).toContain(
    "cssdoc-parser",
  );
  expect(
    service.hover(source, position(source.lastIndexOf(".good") + 2), path, "vue")?.contents,
  ).toContain("A good card.");
  expect(
    service.hover(source, position(source.indexOf('"good"') + 2), path, "vue")?.contents,
  ).toContain("A good card.");
  expect(
    service.definition(source, position(source.indexOf('"good"') + 2), path, "vue"),
  ).toMatchObject({
    uri: path,
    range: { start: position(source.lastIndexOf(".good")) },
  });
});

test("uses untitled preprocessor language IDs for CSS diagnostics", () => {
  const service = new CssDocLanguageService(createIndex(""));

  expect(
    service
      .diagnostics("/** @component box */\n.box { .mixin(); }", "less")
      .some(({ code }) => code === "cssdoc-parser"),
  ).toBe(false);
});
