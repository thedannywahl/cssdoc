import css from "@eslint/css";
import { Linter } from "eslint";
import { expect, test, vi } from "vite-plus/test";

import plugin from "../src/index.ts";

vi.mock(import("@cssdoc/providers"), async (importOriginal) => ({
  ...(await importOriginal()),
  checkPropertyAssignments: () => [
    {
      aspect: "property",
      rule: "invalid-property-value",
      message: "No location",
      severity: "warning",
    },
    {
      aspect: "property",
      rule: "invalid-property-value",
      message: "Located",
      severity: "warning",
      span: { start: { line: 1, column: 0 }, end: { line: 1, column: 5 } },
    },
  ],
  checkPropertyUsage: () => [],
}));

test("reports located property diagnostics without crashing on a missing span", () => {
  const linter = new Linter();
  const messages = linter.verify(
    ".card {}",
    [
      {
        files: ["**/*.css"],
        plugins: { css, cssdoc: plugin },
        language: "css/css",
        rules: { "cssdoc/valid-custom-properties": "error" },
      },
    ],
    { filename: "card.css" },
  );

  expect(messages).toHaveLength(1);
  expect(messages[0].message).toContain("Located");
});
