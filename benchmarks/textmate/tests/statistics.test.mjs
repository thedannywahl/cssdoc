import { expect, test } from "vite-plus/test";

import { summarize } from "../statistics.mjs";

function run(engine, value) {
  return {
    engine,
    wallMs: value,
    maxRss: value,
    timings: {
      importMs: value,
      initMs: value,
      grammarLoadMs: value,
      firstTokenizeMs: value,
      firstCorpusMs: value,
      warm: { scopes: [value, value * 2, value * 3], binary: [value] },
    },
  };
}

test("summarizes process pairs without treating warm iterations as independent trials", () => {
  const report = {
    complete: true,
    trials: [1, 2, 3, 4, 5].map((value) => ({
      runs: [run("fork", value * 2), run("wasm", value)],
    })),
  };

  expect(summarize(report).samples.warmScopesMs).toEqual({
    fork: { median: 12, min: 4, max: 20 },
    wasm: { median: 6, min: 2, max: 10 },
    pairedRatio: { median: 2, min: 2, max: 2 },
    pairedDifference: { median: 6, min: 2, max: 10 },
  });
});

test("does not summarize incomplete evidence as a speedup", () => {
  expect(summarize({ complete: false, trials: [{ comparison: { complete: true } }, {}] })).toEqual({
    complete: false,
    successfulPairs: 1,
  });
});

test("rejects invalid measurements instead of reporting a speedup", () => {
  const report = {
    complete: true,
    trials: Array.from({ length: 5 }, () => ({ runs: [run("fork", 0), run("wasm", 1)] })),
  };

  expect(() => summarize(report)).toThrow("Invalid wallMs sample");
});
