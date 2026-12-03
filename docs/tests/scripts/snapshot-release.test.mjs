import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { MarkdownExit } from "markdown-exit";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer, disposeMdItInstance } from "vitepress";

import buttonExample from "../../.vitepress/data/button-example.data.ts";
import { createDataFreezer } from "../../scripts/freeze-data.mts";
import { freezeSnippets } from "../../scripts/freeze-snippets.mts";
import { snapshotRelease } from "../../scripts/snapshot-release.mts";

test("the release snapshot module loads in native Node", () => {
  const moduleUrl = new URL("../../scripts/snapshot-release.mts", import.meta.url).href;
  expect(() =>
    execFileSync(process.execPath, [
      "--input-type=module",
      "-e",
      "await import(process.argv[1])",
      moduleUrl,
    ]),
  ).not.toThrow();
});

function markdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
  });
}

function assertExampleLink(file, href) {
  if (!href?.startsWith(".")) return;
  const hrefPath = href.split("#")[0].split("?")[0];
  if (!hrefPath.split("/").includes("examples")) return;
  throw new Error(`Frozen page ${file} links to an examples directory: ${href}`);
}

function assertFrozenExampleLinks(target) {
  const markdown = new MarkdownExit();
  for (const file of markdownFiles(join(target, "docs"))) {
    const source = readFileSync(file, "utf8");
    expect(source.split("\n").some((line) => line.trimStart().startsWith("<<<"))).toBe(false);
    for (const token of markdown.parse(source)) {
      for (const child of token.children ?? []) {
        const href = child.attrGet("href") ?? child.attrGet("src");
        assertExampleLink(file, href);
      }
    }
  }
}

test("snapshot link check rejects links to example directories", () => {
  const target = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-links-"));
  try {
    const guide = join(target, "docs/guide");
    mkdirSync(guide, { recursive: true });
    const file = join(guide, "example.md");
    writeFileSync(file, "[example](../../examples/button/button.css#component)");
    expect(() => assertFrozenExampleLinks(target)).toThrow("links to an examples directory");
    writeFileSync(file, "[example](../../../examples/button/button.css)");
    expect(() => assertFrozenExampleLinks(target)).toThrow("links to an examples directory");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});

test("freezes VitePress snippets with region, metadata, and fence content intact", async () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-freeze-snippets-"));
  try {
    const sourceFile = join(directory, "guide.md");
    writeFileSync(
      join(directory, "example.css"),
      '/* #region example */\n.button { content: "```"; }\n/* #endregion example */\n',
    );
    writeFileSync(join(directory, "settings.json"), '{ "name": "button" }\n');
    const source = [
      "---",
      "title: Examples",
      "---",
      "",
      "<<< @/example.css#example{css} [Example]",
      "",
      "<<< ./settings.json",
      "",
      "- <<< ./settings.json",
      "",
      "> <<< ./settings.json",
    ].join("\n");
    const renderer = await createMarkdownRenderer(directory);
    const frozen = freezeSnippets(renderer, sourceFile, source);
    expect(frozen).toMatch(/^---\ntitle: Examples\n---/);
    expect(frozen).toContain("````css [Example]");
    expect(frozen).toContain('content: "```"');
    expect(frozen).not.toContain("<<<");
    const expected = await renderer.renderAsync(source, { path: sourceFile });
    await expect(renderer.renderAsync(frozen, { path: sourceFile })).resolves.toBe(expected);
    expect(() => freezeSnippets(renderer, sourceFile, "<<< @/example.css#missing{css}")).toThrow(
      'Code snippet region "missing" not found',
    );
  } finally {
    disposeMdItInstance();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("freezes new nested loaders once across concurrent pages and preserves prose", async () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-freeze-data-"));
  try {
    const data = join(root, ".vitepress/data/nested");
    const output = join(root, "release");
    mkdirSync(data, { recursive: true });
    writeFileSync(
      join(data, "example.data.ts"),
      "export default { async load() { globalThis.cssdocLoaderCalls = (globalThis.cssdocLoaderCalls ?? 0) + 1; await Promise.resolve(); return { count: globalThis.cssdocLoaderCalls }; } };",
    );
    const renderer = await createMarkdownRenderer(root);
    const freezer = createDataFreezer(renderer, root, output);
    const page = [
      "---",
      "title: Data",
      "---",
      "",
      "<script setup>",
      'import { data } from "../.vitepress/data/nested/example.data";',
      "</script>",
      "",
      "Example path: `.vitepress/data/example`",
    ].join("\n");
    const frozen = await Promise.all(
      ["first", "second"].map((name) =>
        freezer.freeze(join(root, `guide/${name}.md`), join(output, `guide/${name}.md`), page),
      ),
    );
    for (const result of frozen) {
      expect(result).toContain('../snapshot/nested/example"');
      expect(result).toContain("`.vitepress/data/example`");
    }
    expect(readFileSync(join(output, "snapshot/nested/example.ts"), "utf8")).toBe(
      'export const data = {"count":1};\n',
    );
  } finally {
    delete globalThis.cssdocLoaderCalls;
    disposeMdItInstance();
    rmSync(root, { recursive: true, force: true });
  }
});

test("propagates loader failures and rejects non-serializable results", async () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-freeze-data-errors-"));
  try {
    const data = join(root, ".vitepress/data");
    mkdirSync(data, { recursive: true });
    writeFileSync(
      join(data, "failure.data.ts"),
      'export default { load() { throw new Error("loader failed"); } };',
    );
    writeFileSync(
      join(data, "invalid.data.ts"),
      "export default { load() { return undefined; } };",
    );
    const renderer = await createMarkdownRenderer(root);
    const freezer = createDataFreezer(renderer, root, join(root, "release"));
    const freeze = (name) =>
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        `<script setup>\nimport { data } from "./.vitepress/data/${name}.data";\n</script>`,
      );
    await expect(freeze("failure")).rejects.toThrow("loader failed");
    await expect(freeze("invalid")).rejects.toThrow("non-serializable");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nimport { data } from "@/.vitepress/data/example.data";\n</script>',
      ),
    ).rejects.toThrow("Unresolved live import");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nconst data = import("./.vitepress/data/invalid.data");\n</script>',
      ),
    ).rejects.toThrow("Unsupported live data import");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nimport { parseCssDocs } from "@cssdoc/core";\n</script>',
      ),
    ).rejects.toThrow("Unresolved live import");
    await expect(
      freezer.freeze(
        join(root, "guide.md"),
        join(root, "release/guide.md"),
        '<script setup>\nimport example from "@/examples/example";\n</script>',
      ),
    ).rejects.toThrow("Unresolved live import");
  } finally {
    disposeMdItInstance();
    rmSync(root, { recursive: true, force: true });
  }
});

test("builds a self-contained release playground and freezes API, reference data, and snippets", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const target = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-"));
  try {
    await snapshotRelease(root, target, { key: "1.0", version: "1.0.3" }, join(target, "docs"));
    assertFrozenExampleLinks(target);
    const read = (file) => readFileSync(join(target, file), "utf8");
    expect(read("docs/playground.md")).toContain('<CssdocPlayground version="1.0" />');
    expect(read("docs/reference/specification/grammar.md")).not.toContain("<<<");
    const example = readFileSync(join(root, "examples/button/button.css"), "utf8")
      .split("/* #region component */\n")[1]
      .split("\n/* #endregion component */")[0];
    expect(read("docs/guide/write/authoring.md")).toContain(example);
    expect(read("docs/guide/write/authoring.md")).not.toContain("<<<");
    expect(read("docs/guide/write/authoring.md")).not.toContain("examples/button/");
    expect(read("docs/guide/write/authoring.md")).toContain("../../snapshot/button-example");
    expect(read("docs/guide/write/authoring.md")).not.toContain(".vitepress/data/button-example");
    for (const [page, source, region] of [
      ["getting-started", "getting-started/button.css", "component"],
      ["write/variants-and-states", "button-states/button.css", "component"],
      ["write/layouts", "layout/shell.css", "components"],
      ["publish/generators", "x-toggle/toggle.css", "component"],
    ]) {
      const css = readFileSync(join(root, "examples", source), "utf8")
        .split(`/* #region ${region} */\n`)[1]
        .split(`\n/* #endregion ${region} */`)[0];
      expect(read(`docs/guide/${page}.md`)).toContain(css);
      expect(read(`docs/guide/${page}.md`)).not.toContain("<<<");
    }
    expect(read("docs/snapshot/button-example.ts")).toBe(
      `export const data = ${JSON.stringify(buttonExample.load())};\n`,
    );
    expect(read("docs/reference/project/config.md")).not.toContain("<<<");
    expect(read("docs/reference/project/config.md")).not.toContain("schemas/next/");
    expect(read("docs/guide/setup/config.md")).toContain("schemas/1.0/cssdoc.schema.json");
    expect(read("docs/guide/setup/config.md")).not.toContain("schemas/next/");
    for (const scenario of ["config-bem", "config-rscss", "config-bare", "config-cube"]) {
      const css = readFileSync(join(root, "examples", scenario, "button.css"), "utf8")
        .split("/* #region component */\n")[1]
        .split("\n/* #endregion component */")[0];
      expect(read("docs/guide/setup/config.md")).toContain(css);
    }
    expect(read("docs/reference/project/lint.md")).toContain("../../snapshot/lint-rule-reference");
    expect(read("docs/snapshot/lint-rule-reference.ts")).toContain("export const data = ");
    expect(read("docs/snapshot/pattern-reference.ts")).toContain("export const data = ");
    expect(existsSync(join(target, "examples"))).toBe(false);
    expect(existsSync(join(target, "docs/api/packages/typedoc-sidebar.json"))).toBe(true);
    expect(read("docs/snapshot/sidebar.json")).toContain("/api/packages/");
    expect(read("playground/dist/playground.js")).toContain('import "./playground.css";');
    expect(read("playground/dist/playground.css")).toContain(".code-editor");
    const scripts = readdirSync(join(target, "playground/dist"))
      .filter((name) => name.endsWith(".js"))
      .map((name) => read(`playground/dist/${name}`))
      .join("\n");
    expect(scripts).toContain("schemas/1.0/cssdoc.schema.json");
    expect(scripts).not.toContain("schemas/next/cssdoc.schema.json");
    expect(scripts).toContain("A tabbed interface");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
}, 60_000);
