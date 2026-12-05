import { expect, test, vi } from "vite-plus/test";

import { RULE_DESCRIPTIONS, RULE_DOCS } from "../src/docs.ts";

vi.mock(import("../src/fixtures/doc-comments.ts"), () => ({ DOC_COMMENT_FIXTURES: {} }));

test("rule documentation remains available before examples are added", () => {
  expect(RULE_DOCS["missing-summary"].description).toBe(RULE_DESCRIPTIONS["missing-summary"]);
  expect(RULE_DOCS["missing-summary"].fixtures).toEqual({ passes: [], fails: [] });
});
