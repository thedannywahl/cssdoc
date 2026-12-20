import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import {
  renderIndex as renderHtmlIndex,
  renderPage as renderHtmlPage,
} from "../../emitters/html/dist/index.mjs";
import {
  renderEntry,
  renderIndex as renderMarkdownIndex,
} from "../../emitters/markdown/dist/index.mjs";
import { lintFiles } from "../../packages/cli/dist/index.mjs";
import {
  createProjectLoader,
  CssDocConfigFile,
  loadProject,
} from "../../packages/config/dist/index.mjs";
import {
  parseDocComment as parseFullDocComment,
  parseCssDocs,
} from "../../packages/core/dist/index.mjs";
import {
  CssDocConfiguration,
  parseDocComment as parseLiteDocComment,
} from "../../packages/core/dist/lite.mjs";
import { createOxcEmbeddedOptions } from "../../packages/embedded-estree/dist/oxc.mjs";
import {
  createIndex,
  indexFromEntries,
  resolveTemplateImports,
  withImportedSelectorContextsBySource,
} from "../../packages/index/dist/index.mjs";
import { lintCssDocs } from "../../packages/lint-core/dist/index.mjs";
import { highlightDocComment } from "../../packages/providers/dist/index.mjs";
import { CssDocLanguageService } from "../../servers/language-server/dist/index.mjs";
import {
  BENCHMARK_LOOKUPS_PER_BATCH,
  BENCHMARK_SAMPLING,
  BENCHMARK_SCENARIOS,
  BENCHMARK_WORKLOADS as workloads,
} from "../workloads.mts";

const plainComment = `/**
 * @component bench-button - A plain action control.
 * @remarks - Use it for an explicit action.
 */`;
const markdownComment = `/**
 * @component bench-button - A **primary** action control.
 * @remarks - Use a [clear label](https://example.test) and \`short code\`.
 */`;
const plainConfiguration = new CssDocConfiguration();
plainConfiguration.setProseSettings({ mode: "plain" });

function makeCssFixture(recordCount) {
  return Array.from({ length: recordCount }, (_, index) => {
    const name = `bench-${index}`;
    return `/**
 * @component ${name} - Benchmark record ${index}.
 * @modifier -active — Indicates an active state.
 */
.${name} { color: red; }
.${name}.-active { color: blue; }`;
  }).join("\n\n");
}

function makeSelectorSurfaceFixture(count) {
  const docs = Array.from(
    { length: count },
    (_, i) =>
      ` * @part .bench__part-${i} - Part ${i}.\n * @modifier .bench--mod-${i} - Modifier ${i}.`,
  ).join("\n");
  const rules = Array.from(
    { length: count },
    (_, i) => `.bench__part-${i} { color: red; }\n.bench.bench--mod-${i} { color: blue; }`,
  ).join("\n");
  return `/**\n * @component bench - Benchmark record.\n${docs}\n */\n.bench {}\n${rules}`;
}

test("selector surfaces scale within a single record", async ({ bench }) => {
  const css = makeSelectorSurfaceFixture(300);
  const entries = parseCssDocs(css);

  expect(entries).toHaveLength(1);
  expect(entries[0].parts).toHaveLength(300);
  expect(entries[0].modifiers).toHaveLength(300);

  await bench(workloads.selectorSurfaces300, () => parseCssDocs(css)).run(BENCHMARK_SAMPLING);
});

test("part ownership scales to 600 parts", async ({ bench }) => {
  const css = makeSelectorSurfaceFixture(600);
  const entries = parseCssDocs(css);

  expect(entries).toHaveLength(1);
  expect(entries[0].parts).toHaveLength(600);

  await bench(workloads.parse600Parts, () => parseCssDocs(css)).run(BENCHMARK_SAMPLING);
});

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

const corpus = ["controls.css", "panels.css"].map((name) =>
  readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"),
);
const corpusEntries = corpus.flatMap((css) => parseCssDocs(css));
const corpusIndex = indexFromEntries(corpusEntries);
const corpusRenderOptions = {
  lookupFor: () => ({ workspace: { complete: true, sources: [{ index: corpusIndex }] } }),
};
const scenarioConfigs = BENCHMARK_SCENARIOS.map(({ config }) =>
  CssDocConfigFile.loadFile(fileURLToPath(new URL(`../../${config}`, import.meta.url))),
);
const scaling = [128, 1024, 8192].flatMap((size) =>
  ["valid", "near-miss"].map((kind) => ({
    id: `scaling-${kind}-${size}`,
    size,
    kind,
    comment: `/**\n * @component bench-scaling\n * ${kind === "valid" ? `@remarks - ${"a".repeat(size)}` : `@remark${"s".repeat(size)}`}\n */`,
  })),
);

function lookupBatch(index, count) {
  let checksum = 0;
  for (let i = 0; i < BENCHMARK_LOOKUPS_PER_BATCH; i++) {
    const name = i % 4 === 0 ? "not-a-component" : `bench-${i % count}`;
    checksum += index.componentForClass(name)?.name.length ?? 0;
  }
  return checksum;
}

function templateLinkFixture(count) {
  const [base] = parseCssDocs("/** @component base */ .base {}");
  return Array.from({ length: count }, (_, index) => {
    const sourceKey = `components/item-${index}.ts`;
    const entry = {
      ...base,
      name: `item-${index}`,
      source: { file: sourceKey, line: 1, column: 1 },
    };
    return {
      sourceKey,
      entries: [entry],
      exports: [{ exportedName: "Item", entry, kind: "component" }],
      imports:
        index === 0
          ? []
          : [
              {
                owner: entry,
                importedName: "Item",
                specifier: `./item-${index - 1}`,
                start: 5,
                end: 12,
                context: "selector",
              },
            ],
    };
  });
}

function linkTemplateFixture(sources) {
  const resolutions = resolveTemplateImports(sources, { complete: true });
  return withImportedSelectorContextsBySource(sources, resolutions);
}

function makeLinkedTemplateSource(index) {
  return `import { Item } from "./item-0"; /** @component item-${index} */ const Local = styled.div\`\${Item} .item-${index} {}\`;`;
}

function compositionBaseSource(name) {
  return `/** @component base */ export const base = css\`@property ${name} { syntax: '*'; inherits: true; }\`;`;
}

function expectMatchingSources(project, predicate, count) {
  expect(project.messages).toEqual([]);
  expect(project.workspace.sources.filter(predicate)).toHaveLength(count);
}

test("template linking scales across project sources", async ({ bench }) => {
  const small = templateLinkFixture(100);
  const large = templateLinkFixture(1000);

  expect(linkTemplateFixture(small).get("components/item-99.ts")[0].selectorContexts).toHaveLength(
    1,
  );
  expect(linkTemplateFixture(large).get("components/item-999.ts")[0].selectorContexts).toHaveLength(
    1,
  );

  await bench(workloads.templateLink100, () => linkTemplateFixture(small)).run(BENCHMARK_SAMPLING);
  await bench(workloads.templateLink1000, () => linkTemplateFixture(large)).run(BENCHMARK_SAMPLING);
});

/* oxlint-disable vitest/prefer-each -- Vitest's benchmark fixture isn't injected into test.each callbacks. */
for (const [count, cachedId, uncachedId] of [
  [100, workloads.templateEditCached100, workloads.templateEditUncached100],
  [300, workloads.templateEditCached300, workloads.templateEditUncached300],
]) {
  test(`live template edits reuse unaffected links across ${count} sources`, async ({ bench }) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-bench-template-edit-"));
    try {
      writeFileSync(join(dir, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
      writeFileSync(
        join(dir, "item-0.ts"),
        "/** @component item-0 */ export const Item = styled.div`.item-0 {}`;",
      );
      for (let index = 1; index < count; index++) {
        writeFileSync(join(dir, `item-${index}.ts`), makeLinkedTemplateSource(index));
      }
      /* oxlint-enable vitest/prefer-each */
      const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
      const cached = createProjectLoader({ embedded: createOxcEmbeddedOptions });
      const uncached = createProjectLoader({
        embedded: createOxcEmbeddedOptions,
        resolveTemplateModule: () => undefined,
      });
      const file = join(dir, `item-${count - 1}.ts`);
      const changes = [
        makeLinkedTemplateSource(count - 1),
        `${makeLinkedTemplateSource(count - 1)}\n// edited`,
      ];
      const makeEdit = (load) => {
        let version = 0;
        return () => {
          version = 1 - version;
          return load(config, new Map([[file, changes[version]]]));
        };
      };
      const editCached = makeEdit(cached);
      const editUncached = makeEdit(uncached);

      for (const edit of [editCached, editUncached]) {
        const project = edit();

        expectMatchingSources(
          project,
          (source) => source.index.entries[0]?.selectorContexts?.[0]?.target.name === "item-0",
          count - 1,
        );
      }
      for (let iteration = 0; iteration < 10; iteration++) {
        editCached();
        editUncached();
      }

      await bench(cachedId, editCached).run(BENCHMARK_SAMPLING);
      await bench(uncachedId, editUncached).run(BENCHMARK_SAMPLING);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

/* oxlint-disable vitest/prefer-each -- Vitest's benchmark fixture isn't injected into test.each callbacks. */
for (const [count, workload] of [
  [100, workloads.compositionEdit100],
  [300, workloads.compositionEdit300],
]) {
  test(`live composition edits refresh properties across ${count} sources`, async ({ bench }) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-bench-composition-edit-"));
    try {
      writeFileSync(join(dir, "cssdoc.json"), '{"configVersion":1,"sources":["*.ts"]}');
      const file = join(dir, "base.ts");
      writeFileSync(file, compositionBaseSource("--tone"));
      for (let index = 1; index < count; index++) {
        writeFileSync(
          join(dir, `item-${index}.ts`),
          `import { base } from "./base"; /** @component item-${index} */ const Item = styled.div\`\${base};\`;`,
        );
      }
      /* oxlint-enable vitest/prefer-each */
      const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
      const load = createProjectLoader({ embedded: createOxcEmbeddedOptions });
      let version = 0;
      const edit = () => {
        version = 1 - version;
        return load(
          config,
          new Map([[file, compositionBaseSource(version ? "--tone" : "--color")]]),
        );
      };
      for (const expected of ["--tone", "--color"]) {
        const project = edit();

        expectMatchingSources(
          project,
          (source) =>
            source.index.entries[0]?.cssPropertiesDeclared.some(({ name }) => name === expected),
          count,
        );
      }
      for (let iteration = 0; iteration < 10; iteration++) edit();
      await bench(workload, edit).run(BENCHMARK_SAMPLING);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test("full and lite core parse equivalent plain comments", async ({ bench }) => {
  const full = parseFullDocComment(plainComment, plainConfiguration);
  const lite = parseLiteDocComment(plainComment, plainConfiguration);

  expect(full).toEqual(lite);

  await bench(workloads.corePlainFull, () =>
    parseFullDocComment(plainComment, plainConfiguration),
  ).run(BENCHMARK_SAMPLING);
  await bench(workloads.corePlainLite, () =>
    parseLiteDocComment(plainComment, plainConfiguration),
  ).run(BENCHMARK_SAMPLING);
});

test("full core parses realistic Markdown comments", async ({ bench }) => {
  const parsed = parseFullDocComment(markdownComment);

  expect(parsed.prose.some((body) => body.mode === "markdown")).toBe(true);

  await bench(workloads.coreMarkdown, () => parseFullDocComment(markdownComment)).run(
    BENCHMARK_SAMPLING,
  );
});

test("CSS parsing scales across fixed corpus sizes", async ({ bench }) => {
  /* oxlint-disable eslint/no-await-in-loop -- Keep each benchmark serial to avoid measurement interference. */
  for (const fixture of fixtures) {
    await bench(`parse-${fixture.name}`, () => parseCssDocs(fixture.css)).run(BENCHMARK_SAMPLING);
  }
  /* oxlint-enable eslint/no-await-in-loop */
});

test("index construction is measured separately and with parsing", async ({ bench }) => {
  /* oxlint-disable eslint/no-await-in-loop -- Keep each benchmark serial to avoid measurement interference. */
  for (const fixture of fixtures) {
    const indexOnlyId = `index-${fixture.name}`;
    await bench(indexOnlyId, () => indexFromEntries(fixture.entries)).run(BENCHMARK_SAMPLING);

    const parseIndexId = `parse-index-${fixture.name}`;
    await bench(parseIndexId, () => createIndex(fixture.css)).run(BENCHMARK_SAMPLING);
  }
  /* oxlint-enable eslint/no-await-in-loop */
});

test("queries reuse prebuilt indexes", async ({ bench }) => {
  const typical = fixtures[1].index;
  const large = fixtures[2].index;

  expect(typical.componentForClass("bench-11")?.name).toBe("bench-11");
  expect(large.componentForClass("bench-99")?.name).toBe("bench-99");
  expect(lookupBatch(typical, 12)).toBe(1386);
  expect(lookupBatch(large, 100)).toBe(1515);

  await bench(workloads.queryTypical, () => lookupBatch(typical, 12)).run(BENCHMARK_SAMPLING);
  await bench(workloads.queryLarge, () => lookupBatch(large, 100)).run(BENCHMARK_SAMPLING);
});

test("authoring feedback measures linting and highlighting", async ({ bench }) => {
  const typical = fixtures[1];
  const diagnostics = lintCssDocs(typical.css);
  const highlights = highlightDocComment(plainComment);

  expect(diagnostics).toEqual([]);
  expect(highlights.length).toBeGreaterThan(0);

  await bench(workloads.lintTypical, () => lintCssDocs(typical.css)).run(BENCHMARK_SAMPLING);
  await bench(workloads.highlightComment, () => highlightDocComment(plainComment)).run(
    BENCHMARK_SAMPLING,
  );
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

  await bench(workloads.markdownEntry, () => renderEntry(typical[0])).run(BENCHMARK_SAMPLING);
  await bench(workloads.markdownIndex, () => renderMarkdownIndex(typical)).run(BENCHMARK_SAMPLING);
  await bench(workloads.htmlPage, () => renderHtmlPage(typical[0])).run(BENCHMARK_SAMPLING);
  await bench(workloads.htmlIndex, () => renderHtmlIndex(typical)).run(BENCHMARK_SAMPLING);
});

test("end-to-end Markdown generation includes parsing", async ({ bench }) => {
  const output = renderMarkdownIndex(parseCssDocs(fixtures[1].css));

  expect(output).toContain("# CSS API reference");

  await bench(workloads.parseMarkdownIndex, () =>
    renderMarkdownIndex(parseCssDocs(fixtures[1].css)),
  ).run(BENCHMARK_SAMPLING);
});

test("representative corpus parsing, indexing, and linting", async ({ bench }) => {
  expect(corpus.map((css) => Buffer.byteLength(css))).toEqual([687, 541]);
  expect(corpusEntries.map((entry) => entry.name)).toEqual([
    "bench-button",
    "bench-link",
    "bench-panel",
    "bench-card",
  ]);
  expect(indexFromEntries(corpusEntries).componentForClass("bench-button")?.name).toBe(
    "bench-button",
  );
  expect(corpus.flatMap((css) => lintCssDocs(css).map((diagnostic) => diagnostic.rule))).toEqual([
    "undocumented-surface",
  ]);

  await bench(workloads.corpusParse, () => corpus.flatMap((css) => parseCssDocs(css))).run(
    BENCHMARK_SAMPLING,
  );
  await bench(workloads.corpusParseIndex, () =>
    indexFromEntries(corpus.flatMap((css) => parseCssDocs(css))),
  ).run(BENCHMARK_SAMPLING);
  await bench(workloads.corpusLint, () => corpus.flatMap((css) => lintCssDocs(css))).run(
    BENCHMARK_SAMPLING,
  );
});

test("shared scenario projects load and resolve", async ({ bench }) => {
  const projects = scenarioConfigs.map((config) => loadProject(config));

  expect(projects.flatMap((project) => project.messages)).toEqual([]);
  expect(projects.map((project) => project.workspace.sources.length)).toEqual([1, 1, 1, 1, 1]);
  expect(projects.every((project) => project.workspace.sources[0].index.entries.length > 0)).toBe(
    true,
  );

  await bench(workloads.scenarioProjectLoad, () =>
    scenarioConfigs.map((config) => loadProject(config)),
  ).run(BENCHMARK_SAMPLING);
});

test("CLI lint scales beyond the source cache capacity", async ({ bench }) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-bench-cli-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({ configVersion: 1, sources: ["*.css"] }),
    );
    for (let i = 0; i < 300; i++) {
      writeFileSync(join(dir, `item-${i}.css`), `/** @component item-${i} */\n.item-${i} {}`);
    }
    const lint = () => lintFiles(["*.css"], dir);

    expect(lint()).toHaveLength(300);

    await bench(workloads.cliLint300Files, lint).run(BENCHMARK_SAMPLING);
    for (const [count, workload] of [
      [2000, workloads.cliLint2000Files],
      [5000, workloads.cliLint5000Files],
    ]) {
      const source = `/** @component item */\n.item {}`;
      const largeLint = () => Array.from({ length: count }, () => lintCssDocs(source)).length;

      expect(largeLint()).toBe(count);

      /* eslint-disable eslint/no-await-in-loop -- Benchmarks must run serially to avoid measurement interference. */
      await bench(workload, largeLint).run(BENCHMARK_SAMPLING);
      /* eslint-enable eslint/no-await-in-loop -- Serial benchmark loop. */
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 300_000);

test("semantic tokens scale across a large document", async ({ bench }) => {
  const service = new CssDocLanguageService();
  const css = makeCssFixture(1000);

  expect(service.semanticTokens(css).length).toBeGreaterThan(1000);

  await bench(workloads.semanticTokens1000Records, () => service.semanticTokens(css)).run(
    BENCHMARK_SAMPLING,
  );
}, 300_000);

test("inlay hints scale across many custom properties", async ({ bench }) => {
  const css = Array.from(
    { length: 1000 },
    (_, i) =>
      `/** @component item-${i} */\n.item-${i} { color: var(--item-${i}); }\n@property --item-${i} { syntax: "<color>"; inherits: false; initial-value: red; }`,
  ).join("\n");
  const service = new CssDocLanguageService(createIndex(css));

  expect(service.inlayHints(css)).toHaveLength(1000);

  await bench(workloads.inlayHints1000Properties, () => service.inlayHints(css)).run(
    BENCHMARK_SAMPLING,
  );
});

test("irrelevant completion requests in a large Vue file", async ({ bench }) => {
  const text = `<template><div>plain text </div></template>\n<style>\n${makeCssFixture(1000)}\n</style>`;
  const position = { line: 0, character: "<template><div>plain text ".length };
  const service = new CssDocLanguageService(createIndex(""));
  service.openDocument("/benchmark.vue");

  expect(service.completions(text, position, "/benchmark.vue", "vue")).toEqual([]);

  await bench(workloads.completionVue1000Records, () =>
    service.completions(text, position, "/benchmark.vue", "vue"),
  ).run(BENCHMARK_SAMPLING);
});

test("representative corpus renderers and parse-through-render pipeline", async ({ bench }) => {
  const markdown = corpusEntries.map((entry) => renderEntry(entry, corpusRenderOptions));
  const html = corpusEntries.map((entry) => renderHtmlPage(entry, corpusRenderOptions));

  expect(markdown[0]).toContain("# bench-button");
  expect(markdown[0]).toContain("&lt;button>");
  expect(markdown[0]).toContain("```html");
  expect(renderMarkdownIndex(corpusEntries, corpusRenderOptions)).toContain(
    "[bench-button](/bench-button.md)",
  );
  expect(html[0]).toContain("bench-button");
  expect(html[0]).toContain("&#x3C;button>");

  await bench(workloads.corpusMarkdown, () => [
    renderMarkdownIndex(corpusEntries, corpusRenderOptions),
    ...corpusEntries.map((entry) => renderEntry(entry, corpusRenderOptions)),
  ]).run(BENCHMARK_SAMPLING);
  await bench(workloads.corpusHtml, () => [
    renderHtmlIndex(corpusEntries, corpusRenderOptions),
    ...corpusEntries.map((entry) => renderHtmlPage(entry, corpusRenderOptions)),
  ]).run(BENCHMARK_SAMPLING);
  await bench(workloads.corpusParseMarkdown, () => {
    const entries = corpus.flatMap((css) => parseCssDocs(css));
    const index = indexFromEntries(entries);
    const options = { lookupFor: () => ({ workspace: { complete: true, sources: [{ index }] } }) };
    return [
      renderMarkdownIndex(entries, options),
      ...entries.map((entry) => renderEntry(entry, options)),
    ];
  }).run(BENCHMARK_SAMPLING);
});

test("parser scaling for valid and near-miss tags", async ({ bench }) => {
  /* oxlint-disable eslint/no-await-in-loop -- Measure workloads serially. */
  for (const fixture of scaling) {
    const parsed = parseFullDocComment(fixture.comment);

    expect(parsed.component).toBe("bench-scaling");
    expect(parsed.remarks).toBe(fixture.kind === "valid" ? "a".repeat(fixture.size) : undefined);

    await bench(fixture.id, () => parseFullDocComment(fixture.comment)).run(BENCHMARK_SAMPLING);
  }
  /* oxlint-enable eslint/no-await-in-loop */
});
