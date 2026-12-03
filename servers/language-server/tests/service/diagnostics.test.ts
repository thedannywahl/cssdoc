import * as embeddedApi from "@cssdoc/embedded";
import { createIndex } from "@cssdoc/index";
import { expect, test, vi } from "vite-plus/test";

import { CssDocLanguageService } from "../../src/service.ts";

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
