import { expect, test } from "vite-plus/test";

import { corpusHash, textmateCorpus } from "../corpus.mjs";

test("the TextMate corpus has a stable identity and includes the required input shapes", () => {
  const corpus = textmateCorpus();
  const files = corpus.map(({ file }) => file);

  expect(new Set(files).size).toBe(files.length);
  expect(files).toContain("packages/spec/grammar/CssDoc.grammarkdown");
  expect(files).toEqual(
    expect.arrayContaining([
      "synthetic/multiline.css",
      "synthetic/comments.scss",
      "synthetic/comments.less",
      "synthetic/embedded.html",
      "synthetic/embedded.tsx",
      "synthetic/unicode.css",
      "synthetic/long.css",
    ]),
  );
  expect(corpusHash(corpus)).toBe(corpusHash(textmateCorpus()));
  expect(corpusHash(corpus)).not.toBe(corpusHash(corpus.slice(1)));

  const representative = textmateCorpus("representative");

  expect(representative.length).toBeLessThan(corpus.length);
  expect(representative.every(({ file }) => !file.startsWith("synthetic/"))).toBe(true);
  expect(corpusHash(representative)).not.toBe(corpusHash(corpus));
  expect(() => textmateCorpus("unknown")).toThrow("Unknown TextMate corpus");
});
