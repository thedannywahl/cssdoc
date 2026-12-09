import { expect, test } from "vite-plus/test";

import { compareWorkers } from "../comparison.mjs";

const corpus = [
  { file: "a.css", lines: ["first", "second"] },
  { file: "b.css", lines: ["third"] },
];
const worker = () => ({
  corpusHash: "same",
  missing: [],
  scopes: [[1], [2], [3]],
  binary: [[4], [5], [6]],
});

test("comparison identifies the file and line of scope and binary mismatches", () => {
  const fork = worker();
  const wasm = worker();
  wasm.scopes[1] = [9];
  wasm.binary[2] = [9];

  expect(compareWorkers(corpus, fork, wasm)).toMatchObject({
    complete: false,
    missing: [],
    mismatches: [
      { mode: "scopes", file: "a.css", line: 2 },
      { mode: "binary", file: "b.css", line: 1 },
    ],
  });
});

test("missing grammars and invalid worker output cannot produce a complete result", () => {
  const fork = worker();
  const wasm = worker();
  fork.missing.push("source.sassdoc");

  expect(compareWorkers(corpus, fork, wasm)).toMatchObject({
    complete: false,
    missing: ["source.sassdoc"],
  });

  wasm.corpusHash = "different";

  expect(() => compareWorkers(corpus, fork, wasm)).toThrow("hashes differ");

  wasm.corpusHash = fork.corpusHash;
  wasm.binary.pop();

  expect(() => compareWorkers(corpus, fork, wasm)).toThrow("token count");
});
