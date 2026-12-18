import { expect, test } from "vite-plus/test";

import { skipInterpolation, skipString, skipTemplate } from "../src/js-lexemes.ts";

test("skips nested templates and quoted braces within interpolations", () => {
  const source = '${format({x: "}"}, `nested ${call("}")}`)}tail';

  expect(skipInterpolation(source, 0)).toBe(source.indexOf("tail"));
});

test("ignores braces inside line and block comments in interpolations", () => {
  const source = "${call({ value: 1 /* } */ }, // }\r\n  nested)}tail";

  expect(skipInterpolation(source, 0)).toBe(source.indexOf("tail"));
  expect(skipInterpolation("${value /* }", 0)).toBe("${value /* }".length);
});

test("unterminated JavaScript strings and templates stop at the input boundary", () => {
  expect(skipString('"unfinished', 0, '"')).toBe('"unfinished'.length);
  expect(skipTemplate("`unfinished", 0)).toBe("`unfinished".length);
  expect(skipInterpolation("${unfinished", 0)).toBe("${unfinished".length);
});

test("escaped delimiters do not terminate strings or templates", () => {
  const quoted = String.raw`"before\"after"tail`;
  const template = "`before\\`after`tail";

  expect(skipString(quoted, 0, '"')).toBe(quoted.indexOf("tail") - 1);
  expect(skipTemplate(template, 0)).toBe(template.indexOf("tail") - 1);
});
