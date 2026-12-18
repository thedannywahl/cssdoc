import { expect, test } from "vite-plus/test";

import { parseCssDocsFromSource, projectCssWithInterpolations } from "../src/index.ts";

test("keeps static part surfaces owned beside interpolated part modifiers", () => {
  const source = [
    "😀",
    "/** @component card",
    " * @part .card__body {@as body} - Body.",
    " * @pseudo body::before - Decoration.",
    " * @cssstate body:disabled - Disabled.",
    " */",
    "const style = css`",
    ".card {}",
    ".card__body::before {}",
    ".card__body:disabled {}",
    ".card__body--${variant} {}",
    "`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(source.slice(projection.interpolations[0].start, projection.interpolations[0].end)).toBe(
    "${variant}",
  );
  expect(card.parts.find(({ name }) => name === "body")).toMatchObject({
    pseudoElements: [{ name: "before", description: "Decoration." }],
    states: [{ name: "disabled", description: "Disabled." }],
    modifiers: [{ name: "card__body--*", pattern: true }],
  });
  expect(card.pseudoElements).toEqual([]);
  expect(card.states).toEqual([]);
});
