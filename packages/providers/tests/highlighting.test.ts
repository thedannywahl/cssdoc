import { CssDocConfiguration } from "@cssdoc/core/lite";
import { expect, test } from "vite-plus/test";

import { highlightDocComment, highlightDocComments } from "../src/highlighting.ts";

test("classifies reported tag examples and leaves tag mentions in prose alone", () => {
  const source = `/**
 * @component segmented-control {@private} - Description.
 * @remarks a11y - Text.
 * @cssstate :disabled — Text.
 * @part .viewport — Clips.
 * @part .overflow-end {@deprecated} — Text. {@link foo}
 * @remarks - Mention @component inside prose.
 */`;

  expect(
    highlightDocComment(source).map(({ role, start, end }) => [role, source.slice(start, end)]),
  ).toEqual([
    ["blockTag", "@component"],
    ["argument", "segmented-control"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@private"],
    ["inlinePunctuation", "}"],
    ["divider", "-"],
    ["blockTag", "@remarks"],
    ["argument", "a11y"],
    ["divider", "-"],
    ["blockTag", "@cssstate"],
    ["argument", ":disabled"],
    ["divider", "—"],
    ["blockTag", "@part"],
    ["argument", ".viewport"],
    ["divider", "—"],
    ["blockTag", "@part"],
    ["argument", ".overflow-end"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@deprecated"],
    ["inlinePunctuation", "}"],
    ["divider", "—"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@link"],
    ["inlineContent", "foo"],
    ["inlinePunctuation", "}"],
    ["blockTag", "@remarks"],
    ["divider", "-"],
  ]);
});

test("highlights undivided subjects and header-only metadata without overlap", () => {
  const source = "/** @memberOf panel {@restricted} */";
  const spans = highlightDocComment(source);

  expect(spans.map(({ role, start, end }) => [role, source.slice(start, end)])).toEqual([
    ["blockTag", "@memberOf"],
    ["argument", "panel"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@restricted"],
    ["inlinePunctuation", "}"],
  ]);
  expect(spans.every((span, i) => i === 0 || spans[i - 1].end <= span.start)).toBe(true);
});

test("highlights prose custom properties outside inline code", () => {
  const source =
    "/** @remarks - Uses --card-gap, button--secondary, é--variant, and `--hidden-token`. */";
  const spans = highlightDocComment(source).filter(({ role }) => role === "property");

  expect(spans.map(({ start, end }) => source.slice(start, end))).toEqual(["--card-gap"]);
});

test("keeps fenced examples and source strings out of document highlights", () => {
  const source = [
    '.x { content: "/** @component fake */"; }',
    "/* cssdoc-disable missing-summary - mentions --internal */",
    "/** @example -",
    " * ```css",
    " * --hidden: red;",
    " * ```",
    " * @remarks - 😀 Uses --visible.",
    " */",
  ].join("\r\n");
  const spans = highlightDocComments(source);

  expect(
    spans
      .filter(({ role }) => role === "blockTag")
      .map(({ start, end }) => source.slice(start, end)),
  ).toEqual(["@example", "@remarks"]);
  expect(
    spans
      .filter(({ role }) => role === "property")
      .map(({ start, end }) => source.slice(start, end)),
  ).toEqual(["--visible"]);
  expect(spans.every((span, i) => i === 0 || spans[i - 1].end <= span.start)).toBe(true);
});

test.each(["plain", "markdown"] as const)(
  "highlights unscoped inline links while excluding fenced code in %s mode",
  (mode) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const source = "prose {@link card}\r\n```css\r\n{@link hidden}\r\n```\r\n{@link final}";
    const spans = highlightDocComment(source, configuration);
    const links = spans
      .filter((span) => span.role === "inlineContent")
      .map((span) => source.slice(span.start, span.end));

    expect(links).toEqual(["card", "final"]);
    expect(spans.some((span) => span.role === "code")).toBe(true);
    expect(spans.every((span) => !source.slice(span.start, span.end).includes("\r"))).toBe(true);
  },
);

test("highlights IDs and incomplete attributes in structure selectors", () => {
  const source = "/** @structure\n * #card { [data-open\n */";
  const spans = highlightDocComment(source);
  const selectors = spans
    .filter((span) => span.role === "structureSelector")
    .map((span) => source.slice(span.start, span.end));

  expect(selectors).toContain("#card");
  expect(selectors).toContain("[data-open");
});
