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
