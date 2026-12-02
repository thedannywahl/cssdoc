import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("reports an undocumented selector-derived part and offers a doc scaffold", () => {
  const index = createIndex("/** @component card */\n.card {}\n.card__title {}", {
    file: "card.css",
  });
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({ "undocumented-surface": "warn" }),
    undefined,
    undefined,
    undefined,
    undefined,
    { part: { "undocumented-surface": "warn" } },
  );
  const diagnostic = diagnostics.find((item) => item.rule === "undocumented-surface");
  expect(diagnostic?.tag).toBe("part");
  expect(diagnostic?.message).toContain(".card__title");
  expect(diagnostic?.fix?.edits[0].text).toContain("@part");
});
