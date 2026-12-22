import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { optionalBooleanPriorityEntry } from "../../../fixtures/tests/priority-tag-definition.ts";
import { customBlockDisplay } from "../src/custom-block-display.ts";

test("displays legacy blocks and typed optional values without inventing content", () => {
  const [legacy] = parseCssDocs("/** @component legacy */ .legacy {}");
  legacy.customBlocks = { boilerplate: ["Reusable text."] };

  expect(customBlockDisplay(legacy)).toEqual([
    { tag: "@boilerplate", state: "untyped", value: "Reusable text." },
  ]);

  const entry = optionalBooleanPriorityEntry();

  expect(customBlockDisplay(entry)).toEqual([
    { tag: "@priority", state: "valid", value: undefined, prose: undefined },
  ]);
});
