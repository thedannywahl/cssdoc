import { resolveParser } from "@cssdoc/dialects";
import { expect, test } from "vite-plus/test";

import { DocumentIndexCache } from "../../src/service/document-index.ts";

test("document indexes are cached only while their document is open", () => {
  const cache = new DocumentIndexCache();
  const path = "/app/card.css";
  const parse = resolveParser("css");
  const index = (file: string | undefined) =>
    cache.index(".card {}", file, "css", undefined, parse, "test").index;

  expect(index(path)).not.toBe(index(path));
  expect(index(undefined)).not.toBe(index(undefined));

  cache.open(path);
  const openIndex = index(path);

  expect(index(path)).toBe(openIndex);

  cache.close(path);

  expect(index(path)).not.toBe(openIndex);
  expect(index(path)).not.toBe(index(path));
});
