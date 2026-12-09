function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function distribution(values) {
  return { median: median(values), min: Math.min(...values), max: Math.max(...values) };
}

const metrics = {
  wallMs: (run) => run.wallMs,
  importMs: (run) => run.timings.importMs,
  initMs: (run) => run.timings.initMs,
  grammarLoadMs: (run) => run.timings.grammarLoadMs,
  firstTokenizeMs: (run) => run.timings.firstTokenizeMs,
  firstCorpusMs: (run) => run.timings.firstCorpusMs,
  warmScopesMs: (run) => median(run.timings.warm.scopes),
  warmBinaryMs: (run) => median(run.timings.warm.binary),
  maxRss: (run) => run.maxRss,
};

export function summarize(report) {
  if (!report.complete || report.trials.length !== 5) {
    return {
      complete: false,
      successfulPairs: report.trials.filter((trial) => trial.comparison?.complete).length,
    };
  }
  const samples = Object.fromEntries(
    Object.entries(metrics).map(([name, value]) => {
      const pairs = report.trials.map(({ runs }) => {
        const fork = value(runs.find((run) => run.engine === "fork"));
        const wasm = value(runs.find((run) => run.engine === "wasm"));
        if (!Number.isFinite(fork) || !Number.isFinite(wasm) || fork <= 0 || wasm <= 0) {
          throw new Error(`Invalid ${name} sample.`);
        }
        return { fork, wasm };
      });
      return [
        name,
        {
          fork: distribution(pairs.map((pair) => pair.fork)),
          wasm: distribution(pairs.map((pair) => pair.wasm)),
          pairedRatio: distribution(pairs.map((pair) => pair.fork / pair.wasm)),
          pairedDifference: distribution(pairs.map((pair) => pair.fork - pair.wasm)),
        },
      ];
    }),
  );
  return { complete: true, successfulPairs: report.trials.length, samples };
}
