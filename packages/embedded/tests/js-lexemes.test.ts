import { expect, test } from "vite-plus/test";

import { skipInterpolation, skipString, skipTemplate } from "../src/js-lexemes.ts";

test("skips nested templates and quoted braces within interpolations", () => {
  const source = '${format({x: "}"}, `nested ${call("}")}`)}tail';

  expect(skipInterpolation(source, 0)).toBe(source.indexOf("tail"));
});

test("unterminated JavaScript strings and templates stop at the input boundary", () => {
  expect(skipString('"unfinished', 0, '"')).toBe('"unfinished'.length);
  expect(skipTemplate("`unfinished", 0)).toBe("`unfinished".length);
  expect(skipInterpolation("${unfinished", 0)).toBe("${unfinished".length);
});
