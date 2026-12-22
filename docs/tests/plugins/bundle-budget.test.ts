import { randomBytes } from "node:crypto";

import { build, type Plugin } from "vite-plus";
import { expect, test } from "vite-plus/test";

import {
  assertDocsChunkBudget,
  docsBundleBudget,
} from "../../.vitepress/plugins/bundle-budget/index.js";

function virtualEntry(code: string): Plugin {
  return {
    name: "test-entry",
    resolveId: (id) => (id === "virtual:entry" ? "\0virtual:entry" : undefined),
    load: (id) => (id === "\0virtual:entry" ? code : undefined),
  };
}

function expectBudgetBoundary(
  chunk: Omit<Parameters<typeof assertDocsChunkBudget>[0], "code">,
  limit: number,
): void {
  expect(() => assertDocsChunkBudget({ ...chunk, code: "x".repeat(limit) })).not.toThrow();
  expect(() => assertDocsChunkBudget({ ...chunk, code: "x".repeat(limit + 1) })).toThrow(
    `${limit + 1}/${limit} bytes`,
  );
}

test("enforces the ordinary chunk limit in bytes, including at the exact boundary", () => {
  const chunk = { fileName: "app.js", moduleIds: ["/docs/.vitepress/theme/index.ts"] };

  expectBudgetBoundary(chunk, 600_000);

  expect(() => assertDocsChunkBudget({ ...chunk, code: "é".repeat(300_001) })).toThrow(
    "600002/600000 bytes",
  );
});

test("doesn't let ordinary code borrow an indivisible payload's larger budget", () => {
  const chunk = {
    fileName: "layout.js",
    code: "x".repeat(700_000),
    moduleIds: ["/node_modules/elkjs/lib/elk.bundled.js"],
  };

  expect(() => assertDocsChunkBudget(chunk)).not.toThrow();
  expect(() =>
    assertDocsChunkBudget({ ...chunk, moduleIds: [...chunk.moduleIds, "/docs/app.ts"] }),
  ).toThrow("ordinary code");
  expect(() => assertDocsChunkBudget({ ...chunk, moduleIds: [] })).toThrow("ordinary code");
});

test("applies the exceptions only to their corresponding payloads", () => {
  for (const moduleIds of [
    ["/node_modules/@mermaid-js/parser/parser.js"],
    ["/@localSearchIndex"],
    ["/guide/patterns.md", "/.vitepress/data/pattern-reference.data.ts"],
    ["/guide/config-reference.md", "/.vitepress/theme/playground/components/CssdocPlayground.vue"],
  ]) {
    expect(() =>
      assertDocsChunkBudget({ fileName: "payload.js", code: "x".repeat(700_000), moduleIds }),
    ).not.toThrow();
  }
});

test("enforces raw and transfer limits even for a recognized vendor payload", () => {
  const chunk = {
    fileName: "layout.js",
    moduleIds: ["/node_modules/elkjs/lib/elk.bundled.js"],
  };

  expect(() => assertDocsChunkBudget({ ...chunk, code: "x".repeat(1_600_001) })).toThrow(
    "1600001/1600000 bytes",
  );
  expect(() =>
    assertDocsChunkBudget({ ...chunk, code: randomBytes(550_000).toString("hex") }),
  ).toThrow("gzip bytes");
});

test.each([
  {
    title: "the configuration specification retains the schema budget",
    fileName: "config-format.js",
    moduleIds: ["/docs/current/reference/specification/config-format.md"],
    size: 737_176,
  },
  {
    title: "frozen pattern references retain the existing payload cap",
    fileName: "frozen-patterns.js",
    moduleIds: [
      "/docs/releases/1.0.0/docs/guide/patterns.md",
      "/docs/releases/1.0.0/docs/snapshot/pattern-reference.ts",
    ],
    size: 700_000,
  },
])("$title without covering ordinary code", ({ fileName, moduleIds, size }) => {
  const chunk = { fileName, moduleIds, code: "x".repeat(size) };

  expect(() => assertDocsChunkBudget(chunk)).not.toThrow();
  expect(() => assertDocsChunkBudget({ ...chunk, code: "x".repeat(750_001) })).toThrow(
    "750001/750000 bytes",
  );
  expect(() =>
    assertDocsChunkBudget({
      ...chunk,
      moduleIds: [...chunk.moduleIds, "/docs/.vitepress/theme/index.ts"],
    }),
  ).toThrow("ordinary code");
});

test("enforces the local search index's raw budget at its boundary", () => {
  const chunk = { fileName: "search.js", moduleIds: ["/@localSearchIndex1.0.0"] };

  expectBudgetBoundary(chunk, 1_800_000);

  expect(() =>
    assertDocsChunkBudget({ ...chunk, code: randomBytes(400_000).toString("hex") }),
  ).toThrow("gzip bytes");
});

test("the client build plugin rejects oversized generated chunks", async () => {
  await expect(
    build({
      configFile: false,
      logLevel: "silent",
      plugins: [virtualEntry(`console.log("${"x".repeat(600_001)}")`), docsBundleBudget()],
      build: { write: false, minify: false, rolldownOptions: { input: "virtual:entry" } },
    }),
  ).rejects.toThrow("ordinary code");
});

test("the bundle budget leaves server builds untouched", async () => {
  await expect(
    build({
      configFile: false,
      logLevel: "silent",
      plugins: [virtualEntry(`console.log("${"x".repeat(600_001)}")`), docsBundleBudget()],
      build: {
        ssr: true,
        write: false,
        minify: false,
        rolldownOptions: { input: "virtual:entry" },
      },
    }),
  ).resolves.toBeDefined();
});

test.each([
  {
    title: "frozen runtime chunks separate instead of recombining them over budget",
    prefix: "/docs/releases/1.0.0/playground/dist/",
    name: "test-frozen-runtime",
    first: "a.js",
    second: "b.js",
  },
  {
    title: "workspace package chunks under the ordinary budget",
    prefix: "/workspace/packages/",
    name: "test-workspace-packages",
    first: "a/dist/index.js",
    second: "b/dist/index.js",
  },
])("the client keeps $title", async ({ prefix, name, first, second }) => {
  const modules: Plugin = {
    name,
    resolveId: (id) => (id.startsWith(prefix) ? id : undefined),
    load: (id) =>
      id.startsWith(prefix)
        ? `export default function value() { return "${"x".repeat(310_000)}"; }`
        : undefined,
  };

  await expect(
    build({
      configFile: false,
      logLevel: "silent",
      plugins: [
        virtualEntry(
          `import a from "${prefix}${first}"; import b from "${prefix}${second}"; console.log(a(), b());`,
        ),
        modules,
        docsBundleBudget(),
      ],
      build: { write: false, minify: false, rolldownOptions: { input: "virtual:entry" } },
    }),
  ).resolves.toBeDefined();
});

test("the client budget ignores assets when checking chunks", async () => {
  const asset: Plugin = {
    name: "test-asset",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "large.svg", source: "x".repeat(500_001) });
    },
  };

  await expect(
    build({
      configFile: false,
      logLevel: "silent",
      plugins: [virtualEntry("export default 1"), asset, docsBundleBudget()],
      build: { write: false, rolldownOptions: { input: "virtual:entry" } },
    }),
  ).resolves.toBeDefined();
});
