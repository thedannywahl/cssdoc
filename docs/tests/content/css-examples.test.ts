import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { AUTHOR_RULE_NAMES } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { lintCssDocs } from "@cssdoc/lint-core";
import { WHITESPACE_RUN } from "@cssdoc/regex";
import { MarkdownExit } from "markdown-exit";
import { parse } from "postcss";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";

import { docsAuthoringSource } from "../../.vitepress/versions/authoring-source.ts";
import { freezeSnippets } from "../../scripts/freeze-snippets.mts";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const root = join(repo, "docs", docsAuthoringSource(repo));
const authorRules = new Set<string>(AUTHOR_RULE_NAMES);
const markdown = new MarkdownExit();
const snippets = createMarkdownRenderer(fileURLToPath(new URL("../../", import.meta.url)));

function markdownFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return markdownFiles(path);
      return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
    })
    .toSorted();
}

function expectedDiagnostics(info: string): string[] {
  const marker = info.split(WHITESPACE_RUN).find((part) => part.startsWith("invalid="));
  if (!marker) return [];
  const names = marker.slice("invalid=".length).split(",");
  for (const name of names) {
    if (!name || !authorRules.has(name)) {
      throw new Error(`Unknown expected cssdoc diagnostic: ${name}`);
    }
  }
  return names;
}

function lintSnippet(css: string, expected: readonly string[] = []) {
  const index = createIndex(css);
  const options = { rules: Object.fromEntries(expected.map((name) => [name, "warn"])) };
  const diagnostics = lintCssDocs(css, options);
  if (index.entries.length === 0 && css.includes("/**")) {
    parse(css).walkComments((comment) => {
      const source = comment.toString();
      if (!source.startsWith("/**")) return;
      const wrapped = source.replace("/**", "/**\n * @component cssdoc-snippet\n *");
      diagnostics.push(...lintCssDocs(`${wrapped}\n.cssdoc-snippet {}`, options));
    });
  }
  return diagnostics;
}

function checkSnippet(css: string, info: string, where: string): void {
  const expected = expectedDiagnostics(info);
  const diagnostics = lintSnippet(css, expected);
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === "error");

  expect(
    errors.filter((diagnostic) => !expected.includes(diagnostic.rule)),
    `Unexpected diagnostics in ${where}`,
  ).toEqual([]);

  for (const rule of expected) {
    expect(
      diagnostics.some((diagnostic) => diagnostic.rule === rule),
      `Expected ${rule} in ${where}`,
    ).toBe(true);
  }
}

test.each(markdownFiles(root))("%s has valid CSS examples", async (file) => {
  const source = freezeSnippets(await snippets, file, readFileSync(file, "utf8"));
  const blocks = markdown
    .parse(source)
    .filter(
      (token) => token.type === "fence" && token.info.trim().split(WHITESPACE_RUN)[0] === "css",
    );
  for (const block of blocks) {
    const where = `${relative(root, file)}:${(block.map?.[0] ?? 0) + 1}`;

    expect(() => checkSnippet(block.content, block.info, where)).not.toThrow();
  }
});

test.each([
  ["getting-started/button.css", ["button"]],
  ["button-states/button.css", ["button"]],
  ["layout/shell.css", ["site-header", "app-shell"]],
  ["record-kinds/records.css", ["alert", "visually-hidden", "app-shell", "timeout"]],
  ["table-affects/table.css", ["table", "table-cell"]],
  ["tabs-structure/tabs.css", ["tabs"]],
  ["action-row/action-row.css", ["button", "action-row"]],
])("shared docs example %s parses and lints", (file, names) => {
  const css = readFileSync(new URL(`../../../examples/${file}`, import.meta.url), "utf8");

  expect(createIndex(css).entries.map((entry) => entry.name)).toEqual(names);
  expect(() => checkSnippet(css, "css", file)).not.toThrow();
});

test("invalid markers require the named diagnostic rather than suppressing other errors", () => {
  const source = [
    "```css invalid=missing-prose-divider",
    "/** @component card",
    " * @remarks This is missing its divider.",
    " */",
    ".card {}",
    "```",
  ].join("\n");
  const block = markdown.parse(source).find((token) => token.type === "fence");

  expect(block).toBeDefined();

  if (!block) throw new Error("Missing CSS fence.");

  expect(() => checkSnippet(block.content, block.info, "fixture")).not.toThrow();
  expect(() => checkSnippet(block.content, "css", "fixture")).toThrow("Unexpected diagnostics");
  expect(() => checkSnippet(".card {}", block.info, "fixture")).toThrow(
    "Expected missing-prose-divider",
  );
  expect(() =>
    checkSnippet("/** @component card */\n.card {}", "css invalid=missing-summary", "fixture"),
  ).not.toThrow();
  expect(() => expectedDiagnostics("css invalid=not-a-rule")).toThrow(
    "Unknown expected cssdoc diagnostic",
  );
});

test("standalone doc-comment fragments receive grammar diagnostics", () => {
  expect(
    lintSnippet("/**\n * @modifier hover\n * Missing the divider.\n */").some(
      (diagnostic) => diagnostic.rule === "missing-prose-divider",
    ),
  ).toBe(true);
  expect(
    lintSnippet(
      "/** @modifier hover - First. */\n.x {}\n/**\n * @modifier active\n * Missing divider.\n */\n.y {}",
    ).some((diagnostic) => diagnostic.rule === "missing-prose-divider"),
  ).toBe(true);
});

test("malformed CSS is rejected even without a doc comment", () => {
  expect(() => checkSnippet(".card {", "css", "fixture")).toThrow("Unclosed block");
});
