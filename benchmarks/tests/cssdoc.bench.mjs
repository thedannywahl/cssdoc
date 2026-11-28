import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  renderIndex as renderHtmlIndex,
  renderPage as renderHtmlPage,
} from "../../emitters/html/dist/index.mjs";
import {
  renderEntry,
  renderIndex as renderMarkdownIndex,
} from "../../emitters/markdown/dist/index.mjs";
import {
  parseDocComment as parseFullDocComment,
  parseCssDocs,
} from "../../packages/core/dist/index.mjs";
import {
  CssDocConfiguration,
  parseDocComment as parseLiteDocComment,
} from "../../packages/core/dist/lite.mjs";
import { createIndex, indexFromEntries } from "../../packages/index/dist/index.mjs";
import { lintCssDocs } from "../../packages/lint-core/dist/index.mjs";
import { highlightDocComment } from "../../packages/providers/dist/index.mjs";
import { BENCHMARK_WORKLOADS as workloads } from "../workloads.mjs";

const reportDirectory = resolve(".bench-reports");
mkdirSync(reportDirectory, { recursive: true });

const plainComment = `/**
 * @component bench-button
 * @summary A plain action control.
 * @remarks - Use it for an explicit action.
 */`;
const markdownComment = `/**
 * @component bench-button
 * @summary A **primary** action control.
 * @remarks - Use a [clear label](https://example.test) and \`short code\`.
 */`;
const plainConfiguration = new CssDocConfiguration();
plainConfiguration.setProseSettings({ mode: "plain" });

function makeCssFixture(recordCount) {
  return Array.from({ length: recordCount }, (_, index) => {
    const name = `bench-${index}`;
    return `/**
 * @component ${name}
 * @summary Benchmark record ${index}.
 * @modifier -active — Indicates an active state.
 */
.${name} { color: red; }
.${name}.-active { color: blue; }`;
  }).join("\n\n");
}

const fixtures = [
  { name: "small", count: 1 },
  { name: "typical", count: 12 },
  { name: "large", count: 100 },
].map(({ name, count }) => {
  const css = makeCssFixture(count);
  const entries = parseCssDocs(css);
  const index = createIndex(css);
  if (entries.length !== count || index.entries.length !== count) {
    throw new Error(`Expected ${count} benchmark records for the ${name} fixture.`);
  }
  return { name, count, css, entries, index };
});

function optionsFor(id) {
  return {
    warmupTime: 50,
    time: 250,
    writeResult: resolve(reportDirectory, `${id}.json`),
  };
}

test("full and lite core parse equivalent plain comments", async ({ bench }) => {
  const full = parseFullDocComment(plainComment, plainConfiguration);
  const lite = parseLiteDocComment(plainComment, plainConfiguration);
  expect(full).toEqual(lite);

  await bench(workloads.corePlainFull, optionsFor(workloads.corePlainFull), () =>
    parseFullDocComment(plainComment, plainConfiguration),
  ).run();
  await bench(workloads.corePlainLite, optionsFor(workloads.corePlainLite), () =>
    parseLiteDocComment(plainComment, plainConfiguration),
  ).run();
});

test("full core parses realistic Markdown comments", async ({ bench }) => {
  const parsed = parseFullDocComment(markdownComment);
  expect(parsed.prose.some((body) => body.mode === "markdown")).toBe(true);

  await bench(workloads.coreMarkdown, optionsFor(workloads.coreMarkdown), () =>
    parseFullDocComment(markdownComment),
  ).run();
});

test("CSS parsing scales across fixed corpus sizes", async ({ bench }) => {
  /* oxlint-disable eslint/no-await-in-loop -- Keep each benchmark serial to avoid measurement interference. */
  for (const fixture of fixtures) {
    await bench(`parse-${fixture.name}`, optionsFor(`parse-${fixture.name}`), () =>
      parseCssDocs(fixture.css),
    ).run();
  }
  /* oxlint-enable eslint/no-await-in-loop */
});

test("index construction is measured separately and with parsing", async ({ bench }) => {
  /* oxlint-disable eslint/no-await-in-loop -- Keep each benchmark serial to avoid measurement interference. */
  for (const fixture of fixtures) {
    const indexOnlyId = `index-${fixture.name}`;
    await bench(indexOnlyId, optionsFor(indexOnlyId), () =>
      indexFromEntries(fixture.entries),
    ).run();

    const parseIndexId = `parse-index-${fixture.name}`;
    await bench(parseIndexId, optionsFor(parseIndexId), () => createIndex(fixture.css)).run();
  }
  /* oxlint-enable eslint/no-await-in-loop */
});

test("queries reuse prebuilt indexes", async ({ bench }) => {
  const typical = fixtures[1].index;
  const large = fixtures[2].index;
  expect(typical.componentForClass("bench-11")?.name).toBe("bench-11");
  expect(large.componentForClass("bench-99")?.name).toBe("bench-99");

  await bench(workloads.queryTypical, optionsFor(workloads.queryTypical), () =>
    typical.componentForClass("bench-11"),
  ).run();
  await bench(workloads.queryLarge, optionsFor(workloads.queryLarge), () =>
    large.componentForClass("bench-99"),
  ).run();
});

test("authoring feedback measures linting and highlighting", async ({ bench }) => {
  const typical = fixtures[1];
  const diagnostics = lintCssDocs(typical.css);
  const highlights = highlightDocComment(plainComment);
  expect(diagnostics).toEqual([]);
  expect(highlights.length).toBeGreaterThan(0);

  await bench(workloads.lintTypical, optionsFor(workloads.lintTypical), () =>
    lintCssDocs(typical.css),
  ).run();
  await bench(workloads.highlightComment, optionsFor(workloads.highlightComment), () =>
    highlightDocComment(plainComment),
  ).run();
});

test("Markdown and HTML emitters render prebuilt models", async ({ bench }) => {
  const typical = fixtures[1].entries;
  const markdownEntry = renderEntry(typical[0]);
  const markdownIndex = renderMarkdownIndex(typical);
  const htmlPage = renderHtmlPage(typical[0]);
  const htmlIndex = renderHtmlIndex(typical);
  expect(markdownEntry.length).toBeGreaterThan(0);
  expect(markdownIndex.length).toBeGreaterThan(0);
  expect(htmlPage).toContain("<!doctype html>");
  expect(htmlIndex).toContain("<!doctype html>");

  await bench(workloads.markdownEntry, optionsFor(workloads.markdownEntry), () =>
    renderEntry(typical[0]),
  ).run();
  await bench(workloads.markdownIndex, optionsFor(workloads.markdownIndex), () =>
    renderMarkdownIndex(typical),
  ).run();
  await bench(workloads.htmlPage, optionsFor(workloads.htmlPage), () =>
    renderHtmlPage(typical[0]),
  ).run();
  await bench(workloads.htmlIndex, optionsFor(workloads.htmlIndex), () =>
    renderHtmlIndex(typical),
  ).run();
});

test("end-to-end Markdown generation includes parsing", async ({ bench }) => {
  const output = renderMarkdownIndex(parseCssDocs(fixtures[1].css));
  expect(output).toContain("# CSS API reference");

  await bench(workloads.parseMarkdownIndex, optionsFor(workloads.parseMarkdownIndex), () =>
    renderMarkdownIndex(parseCssDocs(fixtures[1].css)),
  ).run();
});
