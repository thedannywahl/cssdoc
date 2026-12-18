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

import { CSSDOC_MODEL_SCHEMA_VERSION } from "@cssdoc/core/lite";
import { MarkdownExit } from "markdown-exit";
import { expect, test } from "vite-plus/test";

import { cssDocSchema } from "../../../packages/core/src/generated/model-schema.ts";
import buttonExample from "../../.vitepress/data/button-example.data.ts";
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
    for (const token of markdown.parse(source)) {
      for (const child of token.children ?? []) {
        const href = child.attrGet("href") ?? child.attrGet("src");
        assertExampleLink(file, href);
      }
    }
  }
}

function assertFrozenSchemas(read, root) {
  expect(read("docs/reference/specification/model-format.md")).toContain(
    "../../snapshot/model-schema",
  );
  expect(read("docs/reference/specification/model-format.md")).toContain(
    "https://cssdoc.dev/schemas/1.1/model.schema.json",
  );
  expect(read("docs/snapshot/model-schema.ts")).toContain(
    JSON.stringify(JSON.stringify(cssDocSchema, null, 2)),
  );
  expect(read("docs/reference/specification/model-format.md")).toContain(
    `\`${CSSDOC_MODEL_SCHEMA_VERSION}\``,
  );
  expect(read("docs/reference/specification/config-format.md")).toContain(
    readFileSync(join(root, "packages/config/cssdoc.schema.json"), "utf8")
      .trimEnd()
      .replaceAll("https://cssdoc.dev/schemas/next/", "https://cssdoc.dev/schemas/1.1/"),
  );
  expect(read("docs/reference/specification/config-format.md")).toContain(
    "https://cssdoc.dev/schemas/1.1/cssdoc.schema.json",
  );
}

function assertFrozenNavigation(read) {
  const sidebar = JSON.parse(read("docs/snapshot/sidebar.json"));
  const links = (items) =>
    items.flatMap((item) => [...(item.link ? [item.link] : []), ...links(item.items ?? [])]);
  const all = Object.values(sidebar).flatMap((items) => links(items));

  expect(all.filter((link) => link.startsWith("/next/"))).toEqual([]);
  expect(all).toContain("/api/packages/@cssdoc/core/");
  expect(all).toContain("/api/packages/@cssdoc/regex/");
  expect(all.filter((link) => link.includes("packages/packages/"))).toEqual([]);
  expect(JSON.parse(read("docs/snapshot/nav.json"))).toEqual([
    { text: "Guides", link: "/guide/" },
    { text: "API", link: "/api/" },
    { text: "Reference", link: "/reference/" },
    { text: "Playground", link: "/playground" },
  ]);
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

test("builds a self-contained release playground and freezes API, reference data, and snippets", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const target = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-"));
  try {
    await snapshotRelease(
      root,
      target,
      { key: "1.1", version: "1.1.0" },
      join(target, "docs"),
      "stable",
    );
    assertFrozenExampleLinks(target);
    const read = (file) => readFileSync(join(target, file), "utf8");

    expect(read("docs/playground.md")).toContain('<CssdocPlayground version="1.1" />');
    expect(read("docs/reference/specification/grammar.md")).not.toContain("<<<");

    assertFrozenSchemas(read, root);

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
      `export const data = ${JSON.stringify(await buttonExample.load())};\n`,
    );
    expect(read("docs/reference/project/config.md")).not.toContain("<<<");
    expect(read("docs/reference/project/config.md")).not.toContain("schemas/next/");
    expect(read("docs/guide/setup/config.md")).toContain("schemas/1.1/cssdoc.schema.json");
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

    assertFrozenNavigation(read);

    expect(read("playground/dist/playground.js")).toContain('import "./playground.css";');
    expect(read("playground/dist/playground.css")).toContain(".code-editor");

    const scripts = readdirSync(join(target, "playground/dist"))
      .filter((name) => name.endsWith(".js"))
      .map((name) => read(`playground/dist/${name}`))
      .join("\n");

    const configSchema = JSON.parse(readFileSync(join(root, "packages/config/cssdoc.schema.json")));

    expect(scripts).toContain(
      configSchema.$id.replace("https://cssdoc.dev/", "").replace("schemas/next/", "schemas/1.1/"),
    );
    expect(scripts).not.toContain("schemas/next/cssdoc.schema.json");
    expect(scripts).toContain("A tabbed interface");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
}, 60_000);
