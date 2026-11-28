import { expect, test } from "vite-plus/test";

import { cssDocEdits } from "../src/comment-format.ts";

const apply = (text: string, edits: ReturnType<typeof cssDocEdits>): string =>
  [...edits]
    .sort((a, b) => b.start - a.start)
    .reduce(
      (value, edit) => value.slice(0, edit.start) + edit.newText + value.slice(edit.end),
      text,
    );

test("adds a closing line only after a CSSDoc record tag", () => {
  expect(apply("/**\n * @component button", cssDocEdits("/**\n * @component button", false))).toBe(
    "/**\n * @component button\n */",
  );
  expect(cssDocEdits("/**\n * @param value string", false)).toEqual([]);
  expect(cssDocEdits("/*\n * @component button", false)).toEqual([]);
});

test("recognizes every built-in CSSDoc record tag", () => {
  for (const tag of ["component", "name", "utility", "declaration"]) {
    expect(cssDocEdits(`/**\n * @${tag} value`, false)).not.toEqual([]);
  }
  expect(cssDocEdits("/**\n * @rule value", false)).toEqual([]);
  expect(cssDocEdits("/**\n * @layout value", false)).toEqual([]);
});

test("formats blank lines before an existing closer", () => {
  const text = "/**\n * @component button\n\n */";
  expect(apply(text, cssDocEdits(text, true))).toBe("/**\n * @component button\n * \n */");
});

test("formats every doc comment across repeated calls", () => {
  const text = "/**\n * @component first\n\n */\n.first {}\n/**\n * @component second\n\n */";
  const expected =
    "/**\n * @component first\n * \n */\n.first {}\n/**\n * @component second\n * \n */";
  expect(apply(text, cssDocEdits(text, true))).toBe(expected);
  expect(apply(text, cssDocEdits(text, true))).toBe(expected);
});

test("preserves the comment indentation and line ending", () => {
  const text = "  /**\r\n   * @name button";
  expect(apply(text, cssDocEdits(text, false))).toBe("  /**\r\n   * @name button\r\n   */");
});

test("closes before existing CSS below the record line instead of consuming it", () => {
  const text = "/**\n * @component foo-bar\n.foo-bar {display:block}";
  expect(apply(text, cssDocEdits(text, false))).toBe(
    "/**\n * @component foo-bar\n */\n.foo-bar {display:block}",
  );
});

test("does not swallow a real at-rule that happens to match a record tag", () => {
  const text = "/**\n * @utility width\n@utility width-4 {  width-size: 4;}";
  expect(apply(text, cssDocEdits(text, false))).toBe(
    "/**\n * @utility width\n */\n@utility width-4 {  width-size: 4;}",
  );
});

test("closes after the last continuation line of the docblock, not the record line", () => {
  const text = "/**\n * @component foo\n * @summary it is foo\n.foo {color:red}";
  expect(apply(text, cssDocEdits(text, false))).toBe(
    "/**\n * @component foo\n * @summary it is foo\n */\n.foo {color:red}",
  );
});
