/** Stable workload IDs used by the benchmark runner and comparison tools. */
export const BENCHMARK_WORKLOADS = {
  corePlainFull: "core-plain-full",
  corePlainLite: "core-plain-lite",
  coreMarkdown: "core-markdown",
  parseSmall: "parse-small",
  parseTypical: "parse-typical",
  parseLarge: "parse-large",
  indexSmall: "index-small",
  indexTypical: "index-typical",
  indexLarge: "index-large",
  parseIndexSmall: "parse-index-small",
  parseIndexTypical: "parse-index-typical",
  parseIndexLarge: "parse-index-large",
  queryTypical: "query-typical",
  queryLarge: "query-large",
  lintTypical: "lint-typical",
  highlightComment: "highlight-comment",
  markdownEntry: "markdown-entry",
  markdownIndex: "markdown-index",
  htmlPage: "html-page",
  htmlIndex: "html-index",
  parseMarkdownIndex: "parse-markdown-index",
  corpusParse: "corpus-parse",
  corpusParseIndex: "corpus-parse-index",
  corpusLint: "corpus-lint",
  corpusMarkdown: "corpus-markdown",
  corpusHtml: "corpus-html",
  corpusParseMarkdown: "corpus-parse-markdown",
  scenarioProjectLoad: "scenario-project-load",
  templateLink100: "template-link-100",
  templateLink1000: "template-link-1000",
  templateEditCached100: "template-edit-cached-100",
  templateEditUncached100: "template-edit-uncached-100",
  templateEditCached300: "template-edit-cached-300",
  templateEditUncached300: "template-edit-uncached-300",
  checkerEditCached100: "checker-edit-cached-100",
  checkerEditUncached100: "checker-edit-uncached-100",
  compositionEdit100: "composition-edit-100",
  compositionEdit300: "composition-edit-300",
  cliLint300Files: "cli-lint-300-files",
  cliLint2000Files: "cli-lint-2000-files",
  cliLint5000Files: "cli-lint-5000-files",
  parse600Parts: "parse-600-parts",
  semanticTokens1000Records: "semantic-tokens-1000-records",
  inlayHints1000Properties: "inlay-hints-1000-properties",
  selectorSurfaces300: "selector-surfaces-300",
  completionVue1000Records: "completion-vue-1000-records",
  scalingValid128: "scaling-valid-128",
  scalingValid1024: "scaling-valid-1024",
  scalingValid8192: "scaling-valid-8192",
  scalingNearMiss128: "scaling-near-miss-128",
  scalingNearMiss1024: "scaling-near-miss-1024",
  scalingNearMiss8192: "scaling-near-miss-8192",
};

/** Revision identifier for the synthetic and corpus benchmark fixtures. */
export const BENCHMARK_FIXTURE_REVISION = "synthetic-and-corpus-v4";

/** Project configs and source files in the shared scenario corpus. */
export const BENCHMARK_SCENARIOS = [
  { config: "examples/button/cssdoc.json", css: "examples/button/button.css" },
  { config: "examples/tabs-bem/cssdoc.json", css: "examples/tabs-bem/tabs.css" },
  { config: "examples/tabs-bare/cssdoc.jsonc", css: "examples/tabs-bare/tabs.css" },
  { config: "examples/tabs-rscss/cssdoc.json", css: "examples/tabs-rscss/tabs.css" },
  { config: "examples/x-banner/cssdoc.jsonc", css: "examples/x-banner/banner.css" },
] as const;

/** Vitest benchmark warmup and measurement durations, in milliseconds. */
export const BENCHMARK_SAMPLING = { warmupTime: 50, time: 250 };
/** Number of logical lookups represented by each query benchmark batch. */
export const BENCHMARK_LOOKUPS_PER_BATCH = 256;
