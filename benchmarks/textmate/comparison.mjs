import { isDeepStrictEqual } from "node:util";

function lineLocations(corpus) {
  return corpus.flatMap(({ file, lines }) => lines.map((_, index) => ({ file, line: index + 1 })));
}

export function compareWorkers(corpus, fork, wasm) {
  const locations = lineLocations(corpus);
  if (fork.corpusHash !== wasm.corpusHash) throw new Error("Worker corpus hashes differ.");
  const mismatches = ["scopes", "binary"].flatMap((mode) =>
    compareLines(mode, locations, fork[mode], wasm[mode]),
  );
  const missing = [...new Set([...fork.missing, ...wasm.missing])].sort((a, b) =>
    a.localeCompare(b),
  );
  return {
    complete: missing.length === 0 && mismatches.length === 0,
    missing,
    forkMissing: fork.missing,
    wasmMissing: wasm.missing,
    mismatches,
  };
}

function compareLines(mode, locations, fork, wasm) {
  if (fork.length !== locations.length || wasm.length !== locations.length) {
    throw new Error(`Unexpected ${mode} token count.`);
  }
  return locations.flatMap((location, index) =>
    isDeepStrictEqual(fork[index], wasm[index])
      ? []
      : [{ mode, ...location, fork: fork[index], wasm: wasm[index] }],
  );
}
