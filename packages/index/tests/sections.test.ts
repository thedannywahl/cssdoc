import { expect, test } from "vite-plus/test";

import { canonicalSectionKey, defaultSectionOrder, remarkSectionTitle } from "../src/index.ts";

test("legacy section names map to their canonical remark sections", () => {
  expect(
    (["usage", "compat", "accessibility", "see", "structure"] as const).map((key) =>
      canonicalSectionKey(key),
    ),
  ).toEqual(["remarks:usage", "remarks:compat", "remarks:a11y", "remarks:see", "structure"]);
});

test("dynamic remark sections precede related records without duplicating built-in sections", () => {
  const order = defaultSectionOrder(["remarks:usage", "remarks:design-notes"]);

  expect(order.filter((key) => canonicalSectionKey(key) === "remarks:usage")).toHaveLength(1);
  expect(order.slice(-2)).toEqual(["remarks:design-notes", "related"]);
});

test("remark headings use built-in labels and readable custom names", () => {
  expect(remarkSectionTitle(undefined)).toBe("Remarks");
  expect(remarkSectionTitle("compat")).toBe("Browser support");
  expect(remarkSectionTitle("a11y")).toBe("Accessibility");
  expect(remarkSectionTitle("design-notes")).toBe("Design Notes");
});
