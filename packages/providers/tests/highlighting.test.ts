import { CssDocConfiguration } from "@cssdoc/core/lite";
import { expect, test } from "vite-plus/test";

import { highlightDocComment } from "../src/highlighting.ts";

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
