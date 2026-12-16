import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { CssDocConfigFile } from "@cssdoc/config";
import { expect, test } from "vite-plus/test";

import { watcherPatterns } from "../../src/server/watch-patterns.ts";

test("uses a broad watcher when relative patterns aren't available", () => {
  const context = {
    supportsRelativePatterns: false,
    workspaceRoots: ["/workspace"],
    configFiles: new Map(),
    providerInputs: new Map(),
    rootFor: () => undefined,
  };

  expect(watcherPatterns(context)).toEqual([
    "**/*.{css,scss,less,vue,svelte,astro,html,js,jsx,ts,tsx,mjs,cjs,mts,cts,md,mdx,json,jsonc}",
  ]);
  expect(
    watcherPatterns({ ...context, supportsRelativePatterns: true, workspaceRoots: [] }),
  ).toEqual(watcherPatterns(context));
});

test("watches nested sources, provider inputs, and external inherited configs", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-watch-patterns-"));
  const root = join(directory, "workspace");
  const nested = join(root, "nested");
  const configPath = join(nested, "cssdoc.json");
  const external = join(directory, "base.json");
  const providerInput = join(directory, "provider.css");
  try {
    mkdirSync(nested, { recursive: true });
    writeFileSync(external, '{"configVersion":1}');
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        extends: ["../../base.json"],
        sources: ["src/**/*.scss", "../escape.css", "/outside.css"],
        providers: [{ path: "./provider.css" }],
      }),
    );
    const config = CssDocConfigFile.loadFile(configPath);
    const patterns = watcherPatterns({
      supportsRelativePatterns: true,
      workspaceRoots: [root],
      configFiles: new Map([[configPath, config]]),
      providerInputs: new Map([[configPath, { sourcePaths: [providerInput], complete: true }]]),
      rootFor: () => root,
    });

    const baseUri = pathToFileURL(root).href;
    const outsideUri = pathToFileURL(directory).href;

    expect(patterns).toContainEqual({ baseUri, pattern: "nested/src/**/*.scss" });
    expect(patterns).toContainEqual({ baseUri, pattern: "nested/provider.css" });
    expect(patterns).toContainEqual({ baseUri: outsideUri, pattern: "base.json" });
    expect(patterns).toContainEqual({ baseUri: outsideUri, pattern: "provider.css" });
    expect(patterns).toContainEqual({ baseUri, pattern: "**/*.css" });
    expect(patterns).not.toContainEqual({ baseUri, pattern: "nested/../escape.css" });
    expect(patterns).not.toContainEqual({ baseUri, pattern: "nested//outside.css" });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("watches in-workspace inherited configs and defaults without duplicate patterns", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-watch-config-"));
  const configPath = join(root, "cssdoc.json");
  const base = join(root, "base.json");
  try {
    writeFileSync(base, '{"configVersion":1}');
    writeFileSync(configPath, '{"configVersion":1,"extends":["./base.json"]}');
    const config = CssDocConfigFile.loadFile(configPath);
    const patterns = watcherPatterns({
      supportsRelativePatterns: true,
      workspaceRoots: [root],
      configFiles: new Map([[configPath, config]]),
      providerInputs: new Map(),
      rootFor: () => root,
    });
    const baseUri = pathToFileURL(root).href;

    expect(patterns).toContainEqual({ baseUri, pattern: "base.json" });
    expect(
      patterns.filter((entry) => typeof entry !== "string" && entry.pattern === "**/*.css"),
    ).toHaveLength(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
