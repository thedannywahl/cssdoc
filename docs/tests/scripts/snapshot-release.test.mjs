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
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { MarkdownExit } from "markdown-exit";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer, disposeMdItInstance } from "vitepress";

import buttonExample from "../../.vitepress/data/button-example.data.ts";
import { freezeSnippets } from "../../scripts/freeze-snippets.mts";
import { snapshotRelease } from "../../scripts/snapshot-release.mts";

function markdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
  });
}

function assertExampleLink(file, href, examples) {
  if (!href?.startsWith(".")) return;
  const hrefPath = href.split("#")[0].split("?")[0];
  if (!hrefPath.split("/").includes("examples")) return;
  const path = resolve(dirname(file), hrefPath);
  const fromExamples = relative(examples, path);
  if (fromExamples === ".." || fromExamples.startsWith(`..${sep}`) || isAbsolute(fromExamples)) {
    throw new Error(`Frozen page ${file} links outside its examples: ${href}`);
  }
}

function assertFrozenExampleLinks(target) {
  const markdown = new MarkdownExit();
  const examples = join(target, "examples");
  for (const file of markdownFiles(join(target, "docs"))) {
    const source = readFileSync(file, "utf8");
    expect(source.split("\n").some((line) => line.trimStart().startsWith("<<<"))).toBe(false);
    for (const token of markdown.parse(source)) {
      for (const child of token.children ?? []) {
        const href = child.attrGet("href") ?? child.attrGet("src");
        assertExampleLink(file, href, examples);
      }
    }
  }
}

test("snapshot link check rejects live example paths and accepts release-local paths", () => {
  const target = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-links-"));
  try {
    const guide = join(target, "docs/guide");
    mkdirSync(guide, { recursive: true });
    const file = join(guide, "example.md");
    writeFileSync(file, "[example](../../examples/button/button.css#component)");
    expect(() => assertFrozenExampleLinks(target)).not.toThrow();
    writeFileSync(file, "[example](../../../examples/button/button.css)");
    expect(() => assertFrozenExampleLinks(target)).toThrow("links outside its examples");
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

test("builds a self-contained release playground and freezes API, reference data, and snippets", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const target = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-"));
  try {
    await snapshotRelease(root, target, { key: "1.0", version: "1.0.3" });
    assertFrozenExampleLinks(target);
    const read = (file) => readFileSync(join(target, file), "utf8");
    expect(read("docs/guide/playground.md")).toContain('<CssdocPlayground version="1.0" />');
    expect(read("docs/guide/grammar.md")).not.toContain("<<<");
    const example = readFileSync(join(root, "examples/button/button.css"), "utf8")
      .split("/* #region component */\n")[1]
      .split("\n/* #endregion component */")[0];
    expect(read("docs/guide/authoring.md")).toContain(example);
    expect(read("docs/guide/authoring.md")).not.toContain("<<<");
    expect(read("docs/guide/authoring.md")).not.toContain("examples/button/");
    expect(read("docs/guide/authoring.md")).toContain("../snapshot/button-example");
    expect(read("docs/guide/authoring.md")).not.toContain(".vitepress/data/button-example");
    expect(read("docs/snapshot/button-example.ts")).toBe(
      `export const data = ${JSON.stringify(buttonExample.load())};\n`,
    );
    expect(read("docs/guide/config-reference.md")).not.toContain("<<<");
    expect(read("docs/guide/config-reference.md")).not.toContain("schemas/next/");
    expect(read("docs/guide/config.md")).toContain("schemas/1.0/cssdoc.schema.json");
    expect(read("docs/guide/config.md")).not.toContain("schemas/next/");
    expect(read("docs/guide/lint-reference.md")).toContain("../snapshot/lint-rule-reference");
    expect(read("docs/snapshot/lint-rule-reference.ts")).toContain("export const data = ");
    expect(read("docs/snapshot/pattern-reference.ts")).toContain("export const data = ");
    expect(read("examples/tabs-bem/tabs.css")).toBe(
      readFileSync(join(root, "examples/tabs-bem/tabs.css"), "utf8"),
    );
    expect(read("examples/tabs-bem/cssdoc.json")).toContain("schemas/1.0/cssdoc.schema.json");
    expect(read("examples/tabs-bem/cssdoc.json")).not.toContain("schemas/next/");
    expect(read("examples/tabs-bare/cssdoc.jsonc")).toContain("schemas/1.0/cssdoc.schema.json");
    expect(readdirSync(join(target, "examples")).toSorted()).toEqual(
      readdirSync(join(root, "examples")).toSorted(),
    );
    expect(existsSync(join(target, "docs/reference/typedoc-sidebar.json"))).toBe(true);
    expect(read("docs/snapshot/sidebar.json")).toContain("/reference/");
    expect(read("playground/dist/playground.js")).toContain('import "./playground.css";');
    expect(read("playground/dist/playground.css")).toContain(".code-editor");
    const scripts = readdirSync(join(target, "playground/dist"))
      .filter((name) => name.endsWith(".js"))
      .map((name) => read(`playground/dist/${name}`))
      .join("\n");
    expect(scripts).toContain("schemas/1.0/cssdoc.schema.json");
    expect(scripts).not.toContain("schemas/next/cssdoc.schema.json");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
}, 60_000);
